const { randomUUID } = require('node:crypto');
const { fechaLocal } = require('./fecha');
const entero = (v,min,max) => Number.isSafeInteger(v) && v>=min && v<=max;
function validarPlan(p) {
 const nombre=typeof p.nombre==='string'?p.nombre.trim():'';
 const precio=Number(p.precio);
 if(!nombre||nombre.length>80||!/^\d{1,8}(?:\.\d{1,2})?$/.test(String(p.precio))||precio<=0||!entero(p.capacidad,1,50)||!entero(p.meses,1,120)) throw Error('Plan inválido.');
 if(p.activo!==undefined && typeof p.activo!=='boolean') throw Error('Estado inválido.');
 return {nombre,precio,capacidad:p.capacidad,meses:p.meses,activo:p.activo??true};
}
function validarBeneficiarios(titular,otros,capacidad) {
 if(!entero(titular,1,2147483647)||!Array.isArray(otros)||otros.some(x=>!entero(x,1,2147483647))) throw Error('Selecciona pacientes válidos.');
 const ids=[titular,...otros];
 if(new Set(ids).size!==ids.length) throw Error('No se permiten pacientes duplicados.');
 if(ids.length>capacidad) throw Error('Se excedió la capacidad del plan, incluyendo al titular.');
 return ids;
}
function folioMembresia(){return 'ALM-'+fechaLocal().slice(0,4)+'-'+randomUUID().replace(/-/g,'').toUpperCase();}
module.exports={validarPlan,validarBeneficiarios,folioMembresia};
