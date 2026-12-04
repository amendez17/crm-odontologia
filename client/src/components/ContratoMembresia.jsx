import {useEffect,useRef,useState} from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import {formatearFechaHora} from '../utils/fecha';

const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const puntos=t=>t.map(([x,y])=>Number(x)+','+Number(y)).join(' ');
function imprimir(c){
 if(c.firmado&&!c.integridad){toast.error('No se puede imprimir: integridad no verificada.');return;}
 const d=c.documento,w=window.open('','_blank');
 if(!w){toast.error('Permite las ventanas emergentes para imprimir.');return;}
 w.opener=null;
 const svg=c.firmado?'<svg viewBox="0 0 1000 1000" width="180" height="100" xmlns="http://www.w3.org/2000/svg">'+c.firma.map(t=>'<polyline points="'+esc(puntos(t))+'" fill="none" stroke="#222" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>').join('')+'</svg>':'';
 w.document.write('<!doctype html><html lang="es"><meta charset="utf-8"><title>Membresía Almar</title><style>@page{size:A4;margin:16mm}body{font:11pt Arial,sans-serif;color:#25221d;line-height:1.45;margin:0}header{background:#f5f0e4;border-bottom:2px solid #c8a24a;padding:16px}h1{font-size:20pt;margin:4px 0}h2{font-size:14pt;color:#806020}p{margin:8px 0}section{break-inside:avoid}.hash{overflow-wrap:anywhere;font-size:9pt}ul{padding-left:20px}</style><body><header><strong>CLÍNICA DENTAL ALMAR</strong><h1>Membresía Almar</h1>'+esc(c.firmado?'Contrato firmado · pendiente de activación':'BORRADOR SIN FIRMA')+'</header><p>Folio: '+esc(d.folio)+' · Versión: '+esc(d.version)+'</p><p>Plan '+esc(d.plan)+' · $'+esc(d.precio)+' MXN · '+esc(d.meses)+' meses · '+esc(d.capacidad)+' personas</p><h2>Integrantes registrados</h2><ul>'+d.integrantes.map(b=>'<li>'+esc(b.nombre)+(b.es_titular?' (Titular)':'')+'</li>').join('')+'</ul><h2>Términos y condiciones</h2>'+d.terminos.map(t=>'<p>'+esc(t)+'</p>').join('')+'<section><h2>Firma y aceptación</h2>'+svg+(c.firmado?'<p>Fecha de firma: '+esc(formatearFechaHora(c.firmado_en))+' · Hora de Mazatlán</p><p class="hash">Hash de firma: '+esc(c.firma_hash)+'</p>':'<p>Sin firma registrada.</p>')+'<p class="hash">Hash del documento: '+esc(c.documento_hash)+'</p><p>Este documento no acredita pago ni membresía activa.</p></section></body></html>');
 w.document.close();w.focus();w.print();
}
export default function ContratoMembresia({id,onFirmado}){
 const [c,setC]=useState(null),[error,setError]=useState(''),[acepta,setAcepta]=useState(false),[firma,setFirma]=useState([]),[guardando,setGuardando]=useState(false);
 const trazos=useRef([]),activo=useRef(null),bloqueo=useRef(false);
 useEffect(()=>{let vivo=true;api.get('/membresias/'+id+'/contrato').then(({data})=>{if(vivo)setC(data);}).catch(e=>{if(vivo)setError(e.response?.data?.error||'No se pudo obtener el contrato.');});return()=>{vivo=false;};},[id]);
 function punto(e){const r=e.currentTarget.getBoundingClientRect();return [Math.max(0,Math.min(1000,Math.round((e.clientX-r.left)*1000/r.width))),Math.max(0,Math.min(1000,Math.round((e.clientY-r.top)*1000/r.height)))];}
 function publicar(){setFirma(trazos.current.map(t=>[...t]));}
 function iniciar(e){if(activo.current!==null||e.button!==0||trazos.current.length>=100)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);activo.current=e.pointerId;trazos.current.push([punto(e)]);publicar();}
 function mover(e){if(activo.current!==e.pointerId||trazos.current.reduce((n,t)=>n+t.length,0)>=4000)return;trazos.current.at(-1).push(punto(e));publicar();}
 function terminar(e){if(activo.current!==e.pointerId)return;activo.current=null;if(trazos.current.at(-1)?.length<2)trazos.current.pop();publicar();}
 async function firmar(){if(bloqueo.current||activo.current!==null||!acepta||!firma.length)return;bloqueo.current=true;setGuardando(true);try{const {data}=await api.post('/membresias/'+id+'/contrato',{acepta:true,firma,documento_hash:c.documento_hash});setC(data);onFirmado?.();toast.success('Contrato firmado');}catch(e){toast.error(e.response?.data?.error||'No se pudo guardar la firma.');}finally{bloqueo.current=false;setGuardando(false);}}
 if(error)return <p role="alert" className="text-red-700">{error}</p>;
 if(!c)return <p>Cargando contrato…</p>;
 const d=c.documento;
 return <div className="space-y-4">
 <header className="rounded-xl border border-[#c8a24a] bg-[#f5f0e4] p-4 text-[#403626]"><p className="text-xs font-bold">CLÍNICA DENTAL ALMAR</p><h2 className="text-xl font-bold">Membresía Almar</h2><p className="break-all text-sm">{d.folio}</p><p>{d.plan} · ${d.precio} MXN · {d.meses} meses</p><p className="text-xs">{d.version} · {c.firmado?'Firmado, pendiente de activación':'Borrador'}</p></header>
 <div><h3 className="font-bold">Integrantes</h3>{d.integrantes.map(b=><p key={b.id}>{b.nombre}{b.es_titular?' (Titular)':''}</p>)}</div>
 <div className="max-h-64 overflow-auto rounded-lg border p-3 text-sm space-y-2"><h3 className="font-bold">Términos y condiciones</h3>{d.terminos.map(t=><p key={t}>{t}</p>)}</div>
 {c.firmado?<><p className={c.integridad?'text-green-700':'text-red-700'}>{c.integridad?'Integridad verificada':'Integridad no verificada'}</p><p>Firmado: {formatearFechaHora(c.firmado_en)}</p><svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="h-32 w-full rounded border bg-white">{c.firma.map((t,i)=><polyline key={i} points={puntos(t)} fill="none" stroke="#222" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>)}</svg></>:<>
 <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={acepta} disabled={guardando} onChange={e=>setAcepta(e.target.checked)}/> Soy el titular identificado y acepto los términos y condiciones mostrados.</label>
 <p className="font-medium">Firma del titular</p><svg aria-label="Área de firma manuscrita" viewBox="0 0 1000 1000" preserveAspectRatio="none" className="h-40 w-full rounded border bg-white" style={{touchAction:'none'}} onPointerDown={guardando?undefined:iniciar} onPointerMove={mover} onPointerUp={terminar} onPointerCancel={terminar} onLostPointerCapture={terminar}>{firma.map((t,i)=><polyline key={i} points={puntos(t)} fill="none" stroke="#222" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>)}</svg>
 <div className="flex gap-2"><button type="button" className="btn-secondary" disabled={guardando} onClick={()=>{trazos.current=[];activo.current=null;publicar();}}>Limpiar firma</button><button type="button" className="btn-primary" disabled={guardando||!acepta||!firma.length} onClick={firmar}>{guardando?'Guardando…':'Firmar contrato'}</button></div></>}
 <p className="text-xs break-all text-surface-500">Hash del documento: {c.documento_hash}</p><button type="button" className="btn-secondary" disabled={c.firmado&&!c.integridad} onClick={()=>imprimir(c)}>Imprimir / Guardar PDF</button>
 </div>;
}
