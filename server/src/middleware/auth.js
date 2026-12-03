const jwt = require('jsonwebtoken');
const { Usuario } = require('../models');

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'Acceso denegado. Token no proporcionado.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (!Number.isSafeInteger(decoded.id) || !Number.isSafeInteger(decoded.v) ||
        !Number.isFinite(decoded.exp) || !['administrador', 'doctor', 'recepcionista'].includes(decoded.rol)) {
      return res.status(401).json({ error: 'Token inválido.' });
    }
    const usuario = await Usuario.findByPk(decoded.id);

    if (!usuario || !usuario.activo || decoded.v !== usuario.token_version || decoded.rol !== usuario.rol) {
      return res.status(401).json({ error: 'Token inválido o usuario inactivo.' });
    }

    req.usuario = usuario;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Token inválido.' });
  }
};

const esAdmin = (req, res, next) => {
  if (req.usuario.rol !== 'administrador') {
    return res.status(403).json({ error: 'Acceso solo para administradores.' });
  }
  next();
};

const esDoctor = (req, res, next) => {
  if (req.usuario.rol !== 'doctor' && req.usuario.rol !== 'administrador') {
    return res.status(403).json({ error: 'Acceso solo para doctores.' });
  }
  next();
};

module.exports = { auth, esAdmin, esDoctor };
