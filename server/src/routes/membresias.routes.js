const express=require('express');
const { Op }=require('sequelize');
const { sequelize, MembresiaPlan, Membresia, MembresiaBeneficiario, MembresiaContrato, Paciente }=require('../models');
const { auth, esCRM, esAdmin }=require('../middleware/auth');
const { registrarActividad }=require('../middleware/logger');
const { validarPlan, validarBeneficiarios, folioMembresia }=require('../utils/membresias');
const {documento,hash,validarFirma}=require('../utils/contratoMembresia');
const router=express.Router();
router.use(auth,esCRM);
const datosPaciente=['id','nombre','apellido','dni'];
const titular={model:Paciente,as:'titular',attributes:datosPaciente};
const beneficiarios={model:MembresiaBeneficiario,as:'beneficiarios',separate:true,include:[{model:Paciente,as:'paciente',attributes:datosPaciente}]};
function fallo(res,e){if(e.name==='SequelizeUniqueConstraintError')return res.status(409).json({error:'Registro duplicado.'});if(e.name?.startsWith('Sequelize')){console.error('Membresías:',e.name);return res.status(500).json({error:'No se pudo completar la operación.'});}return res.status(400).json({error:e.message});}
router.get('/planes',async(req,res)=>{try{res.json(await MembresiaPlan.findAll({order:[['nombre','ASC']]}));}catch(e){fallo(res,e);}});
router.post('/planes',esAdmin,registrarActividad('crear','membresia_plan'),async(req,res)=>{try{res.status(201).json(await MembresiaPlan.create(validarPlan(req.body)));}catch(e){fallo(res,e);}});
router.put('/planes/:id',esAdmin,registrarActividad('editar','membresia_plan'),async(req,res)=>{try{const p=await MembresiaPlan.findByPk(req.params.id);if(!p)return res.status(404).json({error:'Plan no encontrado.'});await p.update(validarPlan(req.body));res.json(p);}catch(e){fallo(res,e);}});
router.get('/',async(req,res)=>{try{
 const page=Math.max(1,Math.min(100000,parseInt(req.query.page)||1)),limit=20;
 const where={};
 if(['borrador','cancelada'].includes(req.query.estado))where.estado=req.query.estado;
 const buscar=typeof req.query.buscar==='string'?req.query.buscar.trim().slice(0,100):'';
 if(buscar)where[Op.or]=['folio','$titular.nombre$','$titular.apellido$','$titular.dni$'].map(k=>({[k]:{[Op.like]:'%'+buscar+'%'}}));
 const {count,rows}=await Membresia.findAndCountAll({where,include:[titular,beneficiarios],subQuery:false,distinct:true,limit,offset:(page-1)*limit,order:[['id','DESC']]});
 const [borradores,canceladas]=await Promise.all([Membresia.count({where:{estado:'borrador'}}),Membresia.count({where:{estado:'cancelada'}})]);
 res.json({membresias:rows,total:count,paginas:Math.max(1,Math.ceil(count/limit)),borradores,canceladas});
}catch(e){fallo(res,e);}});
router.post('/',registrarActividad('crear','membresia'),async(req,res)=>{try{
 const id=await sequelize.transaction(async t=>{
  const p=await MembresiaPlan.findByPk(req.body.plan_id,{transaction:t,lock:t.LOCK.UPDATE});
  if(!p?.activo)throw Error('Selecciona un plan activo.');
  const ids=validarBeneficiarios(req.body.titular_id,req.body.beneficiarios,p.capacidad);
  const pacientes=await Paciente.findAll({where:{id:ids,activo:true},attributes:['id'],transaction:t});
  if(pacientes.length!==ids.length)throw Error('Todos los integrantes deben ser pacientes activos.');
  const m=await Membresia.create({folio:folioMembresia(),titular_id:ids[0],plan_id:p.id,plan_nombre:p.nombre,precio:p.precio,capacidad:p.capacidad,meses:p.meses,creado_por_id:req.usuario.id},{transaction:t});
  await MembresiaBeneficiario.bulkCreate(ids.map((paciente_id,i)=>({membresia_id:m.id,paciente_id,es_titular:i===0})),{transaction:t});
  return m.id;
 });
 res.status(201).json(await Membresia.findByPk(id,{include:[titular,beneficiarios]}));
}catch(e){fallo(res,e);}});
router.put('/:id/cancelar',esAdmin,registrarActividad('cancelar','membresia'),async(req,res)=>{try{
 const motivo=typeof req.body.motivo==='string'?req.body.motivo.trim():'';
 if(!motivo||motivo.length>250)throw Error('Indica el motivo de cancelación (máximo 250 caracteres).');
 const [n]=await Membresia.update({estado:'cancelada',motivo_cancelacion:motivo,cancelado_por_id:req.usuario.id,cancelado_en:new Date()},{where:{id:req.params.id,estado:'borrador'}});
 if(!n)return res.status(409).json({error:'La membresía no existe o no está en borrador.'});
 res.json({id:Number(req.params.id),estado:'cancelada'});
}catch(e){fallo(res,e);}});
function evidencia(c){const fecha=new Date(c.firmado_en).toISOString();return {documento:c.documento,documento_hash:c.documento_hash,firma:c.firma,firmado_en:fecha,usuario_id:c.usuario_id,firma_hash:c.firma_hash,integridad:hash(c.documento)===c.documento_hash&&hash({documento_hash:c.documento_hash,firma:c.firma,firmado_en:fecha,usuario_id:c.usuario_id})===c.firma_hash};}
router.get('/:id/contrato',async(req,res)=>{try{
 const m=await Membresia.findByPk(req.params.id,{include:[titular,beneficiarios]});
 if(!m)return res.status(404).json({error:'Membresía no encontrada.'});
 const c=await MembresiaContrato.findOne({where:{membresia_id:m.id}});
 if(c)return res.json({...evidencia(c),firmado:true});
 if(m.estado!=='borrador')return res.status(409).json({error:'Membresía cancelada.'});
 const d=documento(m);res.json({documento:d,documento_hash:hash(d),firmado:false});
}catch(e){fallo(res,e);}});
router.post('/:id/contrato',registrarActividad('firmar','membresia',{entidadId:req=>req.params.id}),async(req,res)=>{try{
 if(req.body.acepta!==true)throw Error('Se requiere aceptación expresa del titular.');
 const firma=validarFirma(req.body.firma);
 const c=await sequelize.transaction(async t=>{
  const m=await Membresia.findByPk(req.params.id,{transaction:t,lock:t.LOCK.UPDATE});
  if(!m||m.estado!=='borrador')throw Error('Membresía no disponible.');
  if(await MembresiaContrato.findOne({where:{membresia_id:m.id},transaction:t}))throw Error('El contrato ya fue firmado.');
  const integrantes=await MembresiaBeneficiario.findAll({where:{membresia_id:m.id},include:[{model:Paciente,as:'paciente',attributes:datosPaciente}],transaction:t});
  const d=documento({...m.get({plain:true}),beneficiarios:integrantes});
  const documento_hash=hash(d);
  if(req.body.documento_hash!==documento_hash)throw Error('El contrato cambió. Vuelve a abrirlo.');
  const fecha=new Date();fecha.setMilliseconds(0);
  const datos={documento_hash,firma,firmado_en:fecha.toISOString(),usuario_id:req.usuario.id};
  return MembresiaContrato.create({...datos,membresia_id:m.id,documento:d,firma_hash:hash(datos)},{transaction:t});
 });
 res.status(201).json({...evidencia(c),firmado:true});
}catch(e){fallo(res,e);}});
module.exports=router;
