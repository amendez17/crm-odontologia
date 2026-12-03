const express = require('express');
const { InventarioInsumo, InventarioProveedor } = require('../models');
const { auth, esAdmin } = require('../middleware/auth');
const { registrarActividad } = require('../middleware/logger');
const { puedeConsultar, puedeGestionar, validarInsumo, validarProveedor, presentarInsumo } = require('../utils/inventarioCatalogo');
const router = express.Router();
router.use(auth, (req,res,next) => puedeConsultar(req.usuario.rol) ? next() : res.status(403).json({ error: 'Acceso denegado.' }));
const incluir = [{ model: InventarioProveedor, as: 'proveedor', attributes: ['id','nombre','activo'] }];
function fallo(res, error) {
  if (error.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ error: 'El código o nombre ya existe.' });
  console.error('Inventario:', error.name);
  return res.status(500).json({ error: 'No se pudo completar la operación.' });
}
router.get('/insumos', async (req,res) => {
  try {
    const admin = puedeGestionar(req.usuario.rol);
    const rows = await InventarioInsumo.findAll({ where: admin ? {} : { activo:true }, ...(admin ? { include: incluir } : { attributes: { exclude:['costo_compra','proveedor_id'] } }), order:[['nombre','ASC']] });
    res.json(rows.map(x => presentarInsumo(x.toJSON(),req.usuario.rol)));
  } catch(e) { fallo(res,e); }
});
router.get('/proveedores', esAdmin, async (req,res) => {
  try { res.json(await InventarioProveedor.findAll({ order:[['nombre','ASC']] })); } catch(e) { fallo(res,e); }
});
function guardar(Modelo, validar, editar, esInsumo) {
  return async (req,res) => {
    let datos;
    try { datos = validar(req.body || {}); } catch(e) { return res.status(400).json({error:e.message}); }
    try {
      if (esInsumo && datos.proveedor_id != null && !await InventarioProveedor.findByPk(datos.proveedor_id)) return res.status(400).json({error:'Proveedor inexistente.'});
      if (editar) {
        const item = await Modelo.findByPk(req.params.id);
        if (!item) return res.status(404).json({error:'Registro no encontrado.'});
        await item.update(datos);
        return res.json(item);
      }
      res.status(201).json(await Modelo.create(datos));
    } catch(e) { fallo(res,e); }
  };
}
for (const [ruta,Modelo,validar,entidad,esInsumo] of [
  ['/insumos',InventarioInsumo,validarInsumo,'inventario_insumo',true],
  ['/proveedores',InventarioProveedor,validarProveedor,'inventario_proveedor',false]
]) {
  router.post(ruta,esAdmin,registrarActividad('crear',entidad),guardar(Modelo,validar,false,esInsumo));
  router.put(ruta+'/:id',esAdmin,registrarActividad('actualizar',entidad),guardar(Modelo,validar,true,esInsumo));
}
module.exports = router;
