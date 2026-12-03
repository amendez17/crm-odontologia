const express = require('express');
const jwt = require('jsonwebtoken');
const { sequelize, Usuario, LogActividad, RecuperacionPassword } = require('../models');
const { crearServicio } = require('../services/recuperacionPassword');
const { auth } = require('../middleware/auth');
const { enviarCorreoRecuperacion } = require('../services/email');
const { validarPasswordSegura } = require('../utils/passwordPolicy');
const { limitarSolicitudes } = require('../middleware/rateLimit');
const router = express.Router();
const recuperacion = crearServicio({ sequelize, Usuario, LogActividad, RecuperacionPassword });


// POST /api/auth/login
router.post('/login', limitarSolicitudes({ maximo: 5 }), async (req, res) => {
  try {
    const { email, password } = req.body;
    const usuario = await Usuario.findOne({ where: { email, activo: true } });

    if (!usuario || !(await usuario.validarPassword(password))) {
      await LogActividad.create({ accion: 'login_fallido', entidad: 'sesion', detalle: JSON.stringify({ email: String(email || '').slice(0, 150) }), ip: req.ip }).catch(() => {});
      return res.status(401).json({ error: 'Email o contraseña incorrectos.' });
    }

    const token = jwt.sign(
      { id: usuario.id, rol: usuario.rol, v: usuario.token_version },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    await LogActividad.create({ usuario_id: usuario.id, accion: 'login', entidad: 'sesion', detalle: JSON.stringify({ resultado: 'exitoso' }), ip: req.ip }).catch(() => {});

    res.json({
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        email: usuario.email,
        rol: usuario.rol,
        especialidad: usuario.especialidad
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// Solicitud pública: misma respuesta para cuentas existentes y desconocidas.
router.post('/forgot-password', limitarSolicitudes({ maximo: 3 }), async (req, res) => {
  const mensaje = 'Si la cuenta existe, se enviará un correo de recuperación.';
  try {
    const solicitud = await recuperacion.emitir(req.body?.email);
    if (solicitud) {
      try {
        const base = new URL(process.env.CLIENT_URL || 'https://clinicadental-almar.vercel.app');
        if (base.protocol !== 'https:' && !(base.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(base.hostname))) {
          throw new Error('URL de recuperación no segura');
        }
        const link = new URL('/reset-password', base);
        link.hash = solicitud.token;
        await enviarCorreoRecuperacion(solicitud.email, link.toString());
        await LogActividad.create({
          usuario_id: solicitud.usuario_id, accion: 'password_solicitado', entidad: 'sesion', ip: req.ip
        }).catch(() => console.error('No se pudo registrar solicitud de recuperación'));
      } catch (_) {
        await recuperacion.cancelar(solicitud);
        console.error('No se pudo enviar correo de recuperación');
      }
    }
  } catch (_) {
    console.error('No se pudo procesar solicitud de recuperación');
  }
  res.json({ message: mensaje });
});

router.post('/reset-password', limitarSolicitudes({ maximo: 5 }), async (req, res) => {
  const { token, password } = req.body || {};
  const errorPassword = validarPasswordSegura(password);
  if (errorPassword) return res.status(400).json({ error: errorPassword });
  try {
    if (await recuperacion.consumir(token, password, req.ip)) {
      return res.json({ message: 'Contraseña actualizada. Inicia sesión nuevamente.' });
    }
    await LogActividad.create({ accion: 'password_recuperacion_fallida', entidad: 'sesion', ip: req.ip })
      .catch(() => console.error('No se pudo registrar intento de recuperación'));
    return res.status(400).json({ error: 'Enlace inválido, utilizado o expirado. Solicita otro.' });
  } catch (_) {
    console.error('No se pudo completar recuperación de contraseña');
    return res.status(500).json({ error: 'No se pudo actualizar la contraseña. Intenta nuevamente.' });
  }
});
// GET /api/auth/me
router.get('/me', auth, async (req, res) => {
  res.json({
    id: req.usuario.id,
    nombre: req.usuario.nombre,
    apellido: req.usuario.apellido,
    email: req.usuario.email,
    rol: req.usuario.rol,
    especialidad: req.usuario.especialidad
  });
});

// POST /api/auth/cambiar-password
router.post('/cambiar-password', auth, limitarSolicitudes({ maximo: 5 }), async (req, res) => {
  try {
    const { passwordActual, passwordNueva } = req.body || {};
    const errorPassword = validarPasswordSegura(passwordNueva);
    if (errorPassword) return res.status(400).json({ error: errorPassword });
    const cambiado = await sequelize.transaction(async transaction => {
      const usuario = await Usuario.findByPk(req.usuario.id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!usuario || !usuario.activo || usuario.token_version !== req.usuario.token_version ||
          typeof passwordActual !== 'string' || !(await usuario.validarPassword(passwordActual))) return false;
      usuario.password = passwordNueva;
      usuario.token_version += 1;
      await usuario.save({ transaction });
      await RecuperacionPassword.destroy({ where: { usuario_id: usuario.id }, transaction });
      await LogActividad.create({ usuario_id: usuario.id, accion: 'password_cambiado', entidad: 'sesion', ip: req.ip }, { transaction });
      return true;
    });
    if (!cambiado) return res.status(400).json({ error: 'La contraseña actual es incorrecta o la sesión ya no es válida.' });
    res.json({ message: 'Contraseña actualizada correctamente.' });
  } catch (_) {
    res.status(500).json({ error: 'No se pudo actualizar la contraseña.' });
  }
});

module.exports = router;
