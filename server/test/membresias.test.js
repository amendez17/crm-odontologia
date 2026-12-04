const {test}=require('node:test');
const assert=require('node:assert/strict');
const {validarPlan,validarBeneficiarios,folioMembresia}=require('../src/utils/membresias');
test('plan válido',()=>assert.deepEqual(validarPlan({nombre:' Familiar ',precio:'799.00',capacidad:7,meses:24}),{nombre:'Familiar',precio:799,capacidad:7,meses:24,activo:true}));
test('rechaza precios inválidos y capacidad no entera',()=>{for(const precio of [-1,0,'1.001','1e3',null])assert.throws(()=>validarPlan({nombre:'P',precio,capacidad:1,meses:12}));assert.throws(()=>validarPlan({nombre:'P',precio:100,capacidad:1.5,meses:12}));});
test('titular cuenta dentro del límite',()=>{assert.deepEqual(validarBeneficiarios(1,[],1),[1]);assert.deepEqual(validarBeneficiarios(1,[2],2),[1,2]);assert.throws(()=>validarBeneficiarios(1,[2],1));});
test('rechaza duplicados y datos inválidos',()=>{assert.throws(()=>validarBeneficiarios(1,[1],2));assert.throws(()=>validarBeneficiarios(1,[2,2],7));assert.throws(()=>validarBeneficiarios(1,['2'],2));assert.throws(()=>validarBeneficiarios(0,[],1));});
test('folios únicos con prefijo y año local',()=>{const a=folioMembresia(),b=folioMembresia();assert.match(a,/^ALM-\d{4}-[A-F0-9]{32}$/);assert.notEqual(a,b);});
