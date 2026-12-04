const {test}=require('node:test');
const assert=require('node:assert/strict');
const {documento,hash,validarFirma}=require('../src/utils/contratoMembresia');
const m={folio:'ALM-TEST',plan_nombre:'Dual',precio:'499.00',capacidad:2,meses:12,titular_id:1,beneficiarios:[{paciente:{id:2,nombre:'B',apellido:'Prueba'},es_titular:false},{paciente:{id:1,nombre:'A',apellido:'Prueba'},es_titular:true}]};
test('documento usa términos y datos históricos',()=>{const d=documento(m);assert.equal(d.terminos.length,15);assert.equal(d.integrantes[0].id,1);assert.equal(d.precio,'499.00');assert.throws(()=>documento({...m,precio:'500'}));});
test('hash estable ante orden de claves',()=>{assert.equal(hash({b:2,a:1}),hash({a:1,b:2}));assert.notEqual(hash({a:1}),hash({a:2}));});
test('firma válida y trazos vacíos o fuera de rango',()=>{const f=[[[0,0],[100,100]]];assert.deepEqual(validarFirma(f),f);for(const x of [[],[[[0,0],[1,1]]],[[[0,0],[1001,100]]],[[['0',0],[100,100]]]])assert.throws(()=>validarFirma(x));});
test('cambios de titular o firma modifican evidencia',()=>{const d=documento(m);assert.notEqual(hash(d),hash({...d,folio:'OTRO'}));assert.notEqual(hash([[ [0,0],[100,100] ]]),hash([[ [0,0],[200,100] ]]));});
