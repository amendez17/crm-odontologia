const {createHash}=require('node:crypto');
const VERSION='ALMAR-2026-v1';
const TERMINOS=[
'1. Membresías disponibles. Clínica Dental Almar ofrece tres membresías, cuyo pago se realiza en una sola exhibición al contratarla: Personal, 1 año, 1 persona, $299; Dual, 1 año, 2 personas, $499; Familiar, 2 años, 7 personas, $799 (MXN).',
'2. Vigencia. La vigencia inicia en la fecha de pago y termina al cumplirse un año (Personal y Dual) o dos años (Familiar).',
'3. Beneficios. a) Consultas y diagnóstico sin costo durante toda la vigencia; solo se pagan los tratamientos. b) Precios preferenciales en tratamientos dentales conforme al catálogo vigente, con ahorros de hasta 50% según el tratamiento. c) Acceso a atención con especialista y a las especialidades odontológicas disponibles en la clínica, con precio preferencial cuando el tratamiento esté incluido en el catálogo vigente.',
'4. Beneficiarios. Los beneficiarios se registran con nombre completo al contratar la membresía. Los beneficios aplican a todos los beneficiarios registrados. La membresía es personal e intransferible; una vez registrados, los beneficiarios no pueden sustituirse.',
'5. Uso de la membresía. Los beneficios se utilizan únicamente en Clínica Dental Almar, previa cita y sujetos a disponibilidad de agenda. Para recibirlos, el paciente debe presentar su membresía vigente.',
'6. Alcance y exclusiones. La membresía no es un seguro ni cubre el costo de los tratamientos; otorga consultas sin costo y precios preferenciales. No es acumulable con otras promociones o descuentos, y no aplica a tratamientos iniciados o pagados antes de contratarla.',
'7. Precios y catálogo. Los precios preferenciales son los del catálogo vigente de la clínica. Los precios están expresados en pesos mexicanos y pueden actualizarse sin previo aviso.',
'8. Pago de tratamientos. El costo de los tratamientos se cubre por separado. La clínica puede ofrecer planes de pago sin intereses, sujetos a disponibilidad.',
'9. Cancelación y reembolsos. Una vez activada, la membresía no es reembolsable. La clínica podrá cancelarla en caso de uso indebido, suplantación de beneficiarios o proporcionar datos falsos.',
'10. Renovación. Al terminar la vigencia, la membresía puede renovarse al precio vigente en ese momento.',
'11. Convenio empresarial. Las empresas que celebren convenio con la clínica no pagan cuota de afiliación ni están obligadas a contratar membresías. Cada colaborador contrata su membresía de forma individual.',
'12. Datos personales. Los datos proporcionados se tratarán de forma confidencial, conforme al Aviso de Privacidad de la clínica y a la legislación aplicable.',
'13. Modificaciones. La clínica podrá modificar estos términos y condiciones; los cambios aplicarán a las membresías que se contraten a partir de su publicación.',
'14. Contacto. Clínica Dental Almar · Tel. 669 113 0990 / 669 220 4976 · clinicadentalalmar1@gmail.com · Plaza Mazabasto, El Venadillo, Mazatlán, Sinaloa.',
'Al contratar la membresía, el titular acepta estos términos y condiciones.'
];
const planes={Personal:[299,1,12],Dual:[499,2,12],Familiar:[799,7,24]};
function documento(m){
 const p=planes[m.plan_nombre];
 if(!p||p[0]!==Number(m.precio)||p[1]!==m.capacidad||p[2]!==m.meses)throw Error('El plan no coincide con la versión vigente de los términos.');
 const integrantes=m.beneficiarios.map(b=>({id:b.paciente.id,nombre:b.paciente.nombre+' '+b.paciente.apellido,es_titular:!!b.es_titular})).sort((a,b)=>a.id-b.id);
 if(integrantes.filter(b=>b.es_titular).length!==1||!integrantes.some(b=>b.id===m.titular_id&&b.es_titular))throw Error('Titular inválido.');
 return {version:VERSION,folio:m.folio,plan:m.plan_nombre,precio:Number(m.precio).toFixed(2),capacidad:m.capacidad,meses:m.meses,integrantes,terminos:TERMINOS};
}
function canon(v){if(Array.isArray(v))return v.map(canon);if(v&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])]));return v;}
function hash(v){return createHash('sha256').update(JSON.stringify(canon(v))).digest('hex');}
function validarFirma(firma){
 if(!Array.isArray(firma)||firma.length<1||firma.length>100)throw Error('Firma requerida.');
 let total=0,distancia=0;
 for(const trazo of firma){if(!Array.isArray(trazo)||trazo.length<2)throw Error('Trazo inválido.');total+=trazo.length;if(total>4000)throw Error('Firma demasiado extensa.');
 for(let i=0;i<trazo.length;i++){const p=trazo[i];if(!Array.isArray(p)||p.length!==2||p.some(x=>!Number.isInteger(x)||x<0||x>1000))throw Error('Coordenada inválida.');if(i)distancia+=Math.hypot(p[0]-trazo[i-1][0],p[1]-trazo[i-1][1]);}}
 if(distancia<50)throw Error('Firma incompleta.');
 return firma;
}
module.exports={VERSION,documento,hash,validarFirma};
