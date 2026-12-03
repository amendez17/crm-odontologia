export const ZONA = 'America/Mazatlan';
const esFecha = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
function partes(valor = new Date()) {
  return Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:ZONA,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(valor)).map(p=>[p.type,p.value]));
}
export function fechaHoy(valor = new Date()) {
  if(esFecha(valor)) return valor;
  const p=partes(valor); return p.year+'-'+p.month+'-'+p.day;
}
export const fechaCalendario = fecha => new Date(fechaHoy(fecha)+'T12:00:00Z');
export const fechaDesdeCalendario = d => d.toISOString().slice(0,10);
export function sumarDias(fecha,dias) { const d=fechaCalendario(fecha);d.setUTCDate(d.getUTCDate()+dias);return fechaDesdeCalendario(d); }
export function fechaHoraLocal(valor=new Date()) {const p=partes(valor);return p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute;}
export function minutosLocal(valor=new Date()) {const p=partes(valor);return Number(p.hour)*60+Number(p.minute);}
function formato(valor,opciones) {
  if(!valor) return '';
  const d=esFecha(valor)?new Date(valor+'T12:00:00Z'):new Date(valor);
  if(!Number.isFinite(d.getTime())) return '';
  return d.toLocaleString('es-MX',{...opciones,timeZone:esFecha(valor)?'UTC':ZONA});
}
export const formatearFecha = v => formato(v,{year:'numeric',month:'2-digit',day:'2-digit'});
export const formatearFechaHora = v => formato(v,{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
export const formatearHora = v => formato(v,{hour:'2-digit',minute:'2-digit'});
export const fechaLarga = v => formato(v,{weekday:'long',year:'numeric',month:'long',day:'numeric'});
export const fechaCorta = v => formato(v,{day:'numeric',month:'short'});
export const esHoy = v => fechaHoy(v)===fechaHoy();
export const diasEntre = (a,b) => Math.round((fechaCalendario(b)-fechaCalendario(a))/86400000);
export const obtenerZonaHoraria = () => ZONA;
