const crypto = require('node:crypto');
const { validarPasswordSegura } = require('../utils/passwordPolicy');
const VIGENCIA_MS = 15 * 60 * 1000;
const TOKEN_RE = /^[a-f0-9]{64}$/;
const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');

function crearServicio({ sequelize, Usuario, RecuperacionPassword, LogActividad, ahora = Date.now }) {
  async function emitir(email) {
    if (typeof email !== 'string' || !email.trim() || email.length > 150) return null;
    return sequelize.transaction(async transaction => {
      const usuario = await Usuario.findOne({
        where: { email: email.trim(), activo: true },
        transaction, lock: transaction.LOCK.UPDATE
      });
      if (!usuario) return null;
      const token = crypto.randomBytes(32).toString('hex');
      const token_hash = hashToken(token);
      await RecuperacionPassword.upsert({
        usuario_id: usuario.id, email: usuario.email, token_hash,
        token_version: usuario.token_version,
        expira: new Date(ahora() + VIGENCIA_MS)
      }, { transaction });
      return { token, email: usuario.email, usuario_id: usuario.id, token_hash };
    });
  }

  async function consumir(token, password, ip) {
    if (typeof token !== 'string' || !TOKEN_RE.test(token)) return false;
    if (validarPasswordSegura(password)) return false;
    const hash = hashToken(token);
    const candidato = await RecuperacionPassword.findOne({ where: { token_hash: hash } });
    if (!candidato) return false;
    return sequelize.transaction(async transaction => {
      // Mismo orden de bloqueo que emitir(): primero usuario y luego recuperación.
      const usuario = await Usuario.findByPk(candidato.usuario_id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!usuario || !usuario.activo) return false;
      const registro = await RecuperacionPassword.findByPk(usuario.id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!registro || registro.token_hash !== hash ||
          registro.email !== usuario.email || registro.token_version !== usuario.token_version ||
          !(new Date(registro.expira).getTime() > ahora())) return false;

      usuario.password = password;
      usuario.token_version += 1;
      await usuario.save({ transaction });
      await registro.destroy({ transaction });
      await LogActividad.create({
        usuario_id: usuario.id, accion: 'password_recuperado', entidad: 'sesion', ip,
        detalle: JSON.stringify({ resultado: 'exitoso' })
      }, { transaction });
      return true;
    });
  }

  async function cancelar({ usuario_id, token_hash }) {
    // Una entrega fallida no puede eliminar una solicitud posterior.
    await RecuperacionPassword.destroy({ where: { usuario_id, token_hash } });
  }
  return { emitir, consumir, cancelar };
}

module.exports = { crearServicio, hashToken, VIGENCIA_MS };
