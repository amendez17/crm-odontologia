const { DataTypes: D } = require('sequelize');
const sequelize = require('../config/database');
module.exports = sequelize.define('MembresiaPlan', {
 id:{type:D.INTEGER,primaryKey:true,autoIncrement:true},
 nombre:{type:D.STRING(80),allowNull:false,unique:true},
 precio:{type:D.DECIMAL(10,2),allowNull:false},
 capacidad:{type:D.INTEGER,allowNull:false},
 meses:{type:D.INTEGER,allowNull:false},
 activo:{type:D.BOOLEAN,allowNull:false,defaultValue:true}
},{tableName:'membresia_planes',timestamps:true});