const { DataTypes: D } = require('sequelize');
const sequelize = require('../config/database');
module.exports = sequelize.define('MembresiaBeneficiario', {
 id:{type:D.INTEGER,primaryKey:true,autoIncrement:true},
 membresia_id:{type:D.INTEGER,allowNull:false},
 paciente_id:{type:D.INTEGER,allowNull:false},
 es_titular:{type:D.BOOLEAN,allowNull:false,defaultValue:false}
},{tableName:'membresia_beneficiarios',timestamps:true,indexes:[{unique:true,fields:['membresia_id','paciente_id']}]});