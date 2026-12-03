const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
module.exports = sequelize.define('InventarioInsumo', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  codigo: { type: DataTypes.STRING(60), allowNull: false, unique: true },
  nombre: { type: DataTypes.STRING(150), allowNull: false },
  categoria: { type: DataTypes.STRING(100), allowNull: false },
  marca: { type: DataTypes.STRING(100) },
  unidad_compra: { type: DataTypes.STRING(40), allowNull: false },
  unidad_consumo: { type: DataTypes.STRING(40), allowNull: false },
  factor_conversion: { type: DataTypes.DECIMAL(14,4), allowNull: false },
  stock_minimo: { type: DataTypes.DECIMAL(14,4), allowNull: false, defaultValue: 0 },
  costo_compra: { type: DataTypes.DECIMAL(14,4), allowNull: true },
  controla_caducidad: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  proveedor_id: { type: DataTypes.INTEGER, allowNull: true },
  activo: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
}, { tableName: 'inventario_insumos' });
