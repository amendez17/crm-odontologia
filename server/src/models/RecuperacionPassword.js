const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

module.exports = sequelize.define('RecuperacionPassword', {
  usuario_id: {
    type: DataTypes.INTEGER, primaryKey: true,
    references: { model: 'usuarios', key: 'id' },
    onDelete: 'CASCADE'
  },
  token_hash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
  email: { type: DataTypes.STRING(150), allowNull: false },
  token_version: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  expira: { type: DataTypes.DATE, allowNull: false }
}, { tableName: 'recuperaciones_password', timestamps: false });
