const { DataTypes: D } = require('sequelize');
const sequelize = require('../config/database');
module.exports = sequelize.define('Membresia', {
 id:{type:D.INTEGER,primaryKey:true,autoIncrement:true},
 folio:{type:D.STRING(50),allowNull:false,unique:true},
 titular_id:{type:D.INTEGER,allowNull:false},
 plan_id:{type:D.INTEGER,allowNull:false},
 plan_nombre:{type:D.STRING(80),allowNull:false},
 precio:{type:D.DECIMAL(10,2),allowNull:false},
 capacidad:{type:D.INTEGER,allowNull:false},
 meses:{type:D.INTEGER,allowNull:false},
 estado:{type:D.ENUM('borrador','cancelada'),allowNull:false,defaultValue:'borrador'},
 creado_por_id:{type:D.INTEGER,allowNull:false},
 cancelado_por_id:{type:D.INTEGER,allowNull:true},
 cancelado_en:{type:D.DATE,allowNull:true},
 motivo_cancelacion:{type:D.STRING(250),allowNull:true}
},{tableName:'membresias',timestamps:true});