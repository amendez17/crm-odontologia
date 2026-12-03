const ZONA = 'America/Mazatlan';
function partes(valor = new Date()) {
  const d = new Date(valor);
  const p = new Intl.DateTimeFormat('en-CA', {timeZone:ZONA,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(d);
  return Object.fromEntries(p.map(x=>[x.type,x.value]));
}
function fechaLocal(valor = new Date()) {
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) return valor;
  const p=partes(valor); return p.year+'-'+p.month+'-'+p.day;
}
function sumarDias(fecha,dias) {
  const d=new Date(fechaLocal(fecha)+'T12:00:00Z'); d.setUTCDate(d.getUTCDate()+dias); return d.toISOString().slice(0,10);
}
const inicioMes = (valor=new Date()) => fechaLocal(valor).slice(0,7)+'-01';
function instanteLocal(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/.test(valor)) return new Date(valor);
  const base=new Date(valor+'Z');
  if (!Number.isFinite(base.getTime()) || base.toISOString().slice(0,16)!==valor.slice(0,16)) return new Date(NaN);
  let ms=base.getTime();
  for(let i=0;i<3;i++){const p=partes(ms);const wall=Date.parse(p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute+':'+p.second+'Z');const objetivo=Math.floor(base.getTime()/1000)*1000;const delta=objetivo-wall;if(!delta) return new Date(ms);ms+=delta;}
  return new Date(NaN);
}
const inicioDia = fecha => instanteLocal(fecha+'T00:00:00');
const finDia = fecha => new Date(inicioDia(sumarDias(fecha,1)).getTime()-1);
const diasDesde = (fecha,ahora=new Date()) => Math.max(0,Math.round((Date.parse(fechaLocal(ahora)+'T00:00:00Z')-Date.parse(fechaLocal(fecha)+'T00:00:00Z'))/86400000));
module.exports={ZONA,fechaLocal,sumarDias,inicioMes,instanteLocal,inicioDia,finDia,diasDesde};
