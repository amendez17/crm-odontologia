const express = require('express');
const { sequelize, Usuario, RecuperacionPassword } = require('../models');
const { auth, esAdmin } = require('../middleware/auth');
const { validarPasswordSegura } = require('../utils/passwordPolicy');
const router = express.Router();
const CAMPOS = ['nombre', 'apellido', 'email', 'rol', 'especialidad', 'telefono', 'cedula', 'activo'];
const datosPermitidos = body => Object.fromEntries(CAMPOS.filter(c => Object.prototype.hasOwnProperty.call(body || {}, c)).map(c => [c, body[c]]));

// GET /api/usuarios
router.get('/', auth, esAdmin, async (req, res) => {
  try {
    const usuarios = await Usuario.findAll({
      attributes: { exclude: ['password'] },
      order: [['nombre', 'ASC']]
    });
    res.json(usuarios);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/usuarios/doctores
router.get('/doctores', auth, async (req, res) => {
  try {
    const doctores = await Usuario.findAll({
      where: { rol: 'doctor', activo: true },
      attributes: { exclude: ['password'] },
      order: [['nombre', 'ASC']]
    });
    res.json(doctores);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/usuarios/:id
router.get('/:id', auth, async (req, res) => {
  try {
    if (req.usuario.rol !== 'administrador' && Number(req.params.id) !== req.usuario.id) {
      return res.status(403).json({ error: 'Sin permisos para consultar este usuario.' });
    }
    const usuario = await Usuario.findByPk(req.params.id, {
      attributes: { exclude: ['password'] }
    });
    if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado.' });
    res.json(usuario);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/usuarios
router.post('/', auth, esAdmin, async (req, res) => {
  try {
    const errorPassword = validarPasswordSegura(req.body.password);
    if (errorPassword) return res.status(400).json({ error: errorPassword });
    const usuario = await Usuario.create({ ...datosPermitidos(req.body), password: req.body.password });
    const { password, ...data } = usuario.toJSON();
    res.status(201).json(data);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PUT /api/usuarios/:id
router.put('/:id', auth, esAdmin, async (req, res) => {
  try {
    const { password } = req.body || {};
    if (password !== undefined && password !== '') {
      const errorPassword = validarPasswordSegura(password);
      if (errorPassword) return res.status(400).json({ error: errorPassword });
    }
    const data = await sequelize.transaction(async transaction => {
      const usuario = await Usuario.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!usuario) return null;
      usuario.set(datosPermitidos(req.body));
      if (password) usuario.password = password;
      if (['email', 'rol', 'activo', 'password'].some(c => usuario.changed(c))) {
        usuario.token_version += 1;
        await RecuperacionPassword.destroy({ where: { usuario_id: usuario.id }, transaction });
      }
      await usuario.save({ transaction });
      const { password: _, ...resultado } = usuario.toJSON();
      return resultado;
    });
    if (!data) return res.status(404).json({ error: 'Usuario no encontrado.' });
    res.json(data);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE /api/usuarios/:id (soft delete)
router.delete('/:id', auth, esAdmin, async (req, res) => {
  try {
    const encontrado = await sequelize.transaction(async transaction => {
      const usuario = await Usuario.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!usuario) return false;
      usuario.activo = false;
      usuario.token_version += 1;
      await usuario.save({ transaction });
      await RecuperacionPassword.destroy({ where: { usuario_id: usuario.id }, transaction });
      return true;
    });
    if (!encontrado) return res.status(404).json({ error: 'Usuario no encontrado.' });
    res.json({ message: 'Usuario desactivado.' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
