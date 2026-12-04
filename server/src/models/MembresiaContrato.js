const {DataTypes:D}=require('sequelize');
const sequelize=require('../config/database');
module.exports=sequelize.define('MembresiaContrato',{
 id:{type:D.INTEGER,primaryKey:true,autoIncrement:true},
 membresia_id:{type:D.INTEGER,allowNull:false,unique:true},
 documento:{type:D.JSON,allowNull:false},
 documento_hash:{type:D.STRING(64),allowNull:false},
 firma:{type:D.JSON,allowNull:false},
 firma_hash:{type:D.STRING(64),allowNull:false},
 firmado_en:{type:D.DATE,allowNull:false},
 usuario_id:{type:D.INTEGER,allowNull:false}
},{tableName:'membresia_contratos',timestamps:true});