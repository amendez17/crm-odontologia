const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
module.exports = sequelize.define('InventarioProveedor', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  nombre: { type: DataTypes.STRING(150), allowNull: false, unique: true },
  contacto: { type: DataTypes.STRING(150) },
  telefono: { type: DataTypes.STRING(40) },
  email: { type: DataTypes.STRING(150) },
  activo: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
}, { tableName: 'inventario_proveedores' });
