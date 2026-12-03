import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';
import { FiPlus, FiEdit2, FiSearch } from 'react-icons/fi';

const insumo = { codigo:'', nombre:'', categoria:'', marca:'', unidad_compra:'', unidad_consumo:'', factor_conversion:'1', stock_minimo:'0', costo_compra:'', proveedor_id:'', controla_caducidad:false, activo:true };
const proveedor = { nombre:'', contacto:'', telefono:'', email:'', activo:true };
const campos = [
  ['codigo','Código'], ['nombre','Nombre'], ['categoria','Categoría'], ['marca','Marca'],
  ['unidad_compra','Unidad de compra'], ['unidad_consumo','Unidad de consumo'],
  ['factor_conversion','Unidades de consumo por compra','number'], ['stock_minimo','Stock mínimo (unidad de consumo)','number'],
  ['costo_compra','Costo por unidad de compra (MXN)','number']
];
export default function Inventario() {
  const { usuario } = useAuth();
  const admin = usuario?.rol === 'administrador';
  const [tab,setTab] = useState('insumos');
  const [items,setItems] = useState([]);
  const [proveedores,setProveedores] = useState([]);
  const [buscar,setBuscar] = useState('');
  const [form,setForm] = useState(null);
  const [editando,setEditando] = useState(null);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  async function cargar() {
    setLoading(true);
    try {
      const [i,p] = await Promise.all([api.get('/inventario/insumos'),admin ? api.get('/inventario/proveedores') : Promise.resolve({data:[]})]);
      setItems(i.data); setProveedores(p.data);
    } catch(e) { toast.error(e.response?.data?.error || 'No se pudo cargar inventario'); }
    finally { setLoading(false); }
  }
  useEffect(() => { cargar(); }, [admin]);
  const esInsumo = tab === 'insumos';
  const lista = (esInsumo ? items : proveedores).filter(i => [i.nombre,i.codigo,i.categoria,i.marca].some(v => String(v || '').toLowerCase().includes(buscar.toLowerCase())));
  function abrir(item) {
    const base = esInsumo ? insumo : proveedor;
    setEditando(item?.id || null);
    setForm(Object.fromEntries(Object.keys(base).map(k => [k,item?.[k] ?? base[k]])));
  }
  async function guardar(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const url = '/inventario/' + tab;
      if (editando) await api.put(url+'/'+editando,form);
      else await api.post(url,form);
      setForm(null); toast.success('Registro guardado'); await cargar();
    } catch(e) { toast.error(e.response?.data?.error || 'No se pudo guardar'); }
    finally { setSaving(false); }
  }
  const cambiar = (k,v) => setForm(f => ({...f,[k]:v}));
  const money = v => v == null || v === '' ? '—' : Number(v).toLocaleString('es-MX',{style:'currency',currency:'MXN',maximumFractionDigits:4});
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold text-primary-800">Inventario clínico</h1><p className="text-sm text-surface-500">Catálogo de materiales y proveedores</p></div>
      {admin && <button className="btn-primary flex items-center gap-2" onClick={() => abrir(null)}><FiPlus/> {esInsumo?'Nuevo insumo':'Nuevo proveedor'}</button>}
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="card"><p className="text-sm text-surface-500">Insumos activos</p><p className="text-2xl font-bold text-primary-800">{items.filter(i=>i.activo).length}</p></div>
      <div className="card"><p className="text-sm text-surface-500">Con control de caducidad</p><p className="text-2xl font-bold text-primary-800">{items.filter(i=>i.activo && i.controla_caducidad).length}</p></div>
    </div>
    <p className="text-sm text-surface-600">Etapa de catálogo: las existencias reales se habilitarán con entradas y salidas.</p>
    <div className="flex gap-2 flex-wrap">
      <button className={esInsumo?'btn-primary':'btn-secondary'} onClick={()=>{setTab('insumos');setBuscar('');}}>Insumos</button>
      {admin && <button className={!esInsumo?'btn-primary':'btn-secondary'} onClick={()=>{setTab('proveedores');setBuscar('');}}>Proveedores</button>}
    </div>
    <div className="flex items-center gap-2"><FiSearch/><input className="input-field" placeholder="Buscar por nombre, código o categoría" value={buscar} onChange={e=>setBuscar(e.target.value)}/></div>
    {loading ? <p>Cargando...</p> : <div className="card overflow-x-auto p-0"><table className="table-modern"><thead><tr>
      {esInsumo ? <><th>Código / insumo</th><th>Categoría</th><th>Presentación</th><th>Mínimo</th><th>Caducidad</th>{admin&&<><th>Proveedor</th><th>Costo compra</th></>}</> : <><th>Proveedor</th><th>Contacto</th><th>Teléfono</th><th>Correo</th></>}
      <th>Estado</th>{admin&&<th>Acciones</th>}
    </tr></thead><tbody>{lista.map(i=><tr key={i.id}>
      {esInsumo ? <><td><strong>{i.nombre}</strong><p className="text-xs">{i.codigo} · {i.marca||'Sin marca'}</p></td><td>{i.categoria}</td><td>{i.unidad_compra} = {Number(i.factor_conversion)} {i.unidad_consumo}</td><td>{Number(i.stock_minimo)}</td><td>{i.controla_caducidad?'Sí':'No'}</td>{admin&&<><td>{i.proveedor?.nombre||'—'}</td><td>{money(i.costo_compra)}</td></>}</> : <><td>{i.nombre}</td><td>{i.contacto||'—'}</td><td>{i.telefono||'—'}</td><td>{i.email||'—'}</td></>}
      <td>{i.activo?'Activo':'Inactivo'}</td>{admin&&<td><button aria-label="Editar" className="p-2 text-amber-600" onClick={()=>abrir(i)}><FiEdit2/></button></td>}
    </tr>)}{!lista.length&&<tr><td colSpan={10} className="py-8 text-center">No hay registros</td></tr>}</tbody></table></div>}
    {admin&&form&&<Modal isOpen={true} onClose={()=>{if(!saving)setForm(null);}} title={(editando?'Editar ':'Nuevo ')+(esInsumo?'insumo':'proveedor')}>
      <form onSubmit={guardar} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(esInsumo?campos:[['nombre','Nombre'],['contacto','Contacto'],['telefono','Teléfono'],['email','Correo','email']]).map(([k,label,type])=><label key={k} className="text-sm">{label}<input className="input-field" type={type||'text'} value={form[k]} required={['codigo','nombre','categoria','unidad_compra','unidad_consumo','factor_conversion','stock_minimo'].includes(k)} min={type==='number'?(k==='factor_conversion'?'0.0001':'0'):undefined} step={type==='number'?'0.0001':undefined} onChange={e=>cambiar(k,e.target.value)}/></label>)}
          {esInsumo&&<label className="text-sm">Proveedor<select className="input-field" value={form.proveedor_id} onChange={e=>cambiar('proveedor_id',e.target.value)}><option value="">Sin proveedor</option>{proveedores.filter(p=>p.activo||String(p.id)===String(form.proveedor_id)).map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}</select></label>}
        </div>
        {esInsumo&&<><p className="text-sm">Una unidad de compra equivale a {form.factor_conversion||'—'} {form.unidad_consumo||'unidades de consumo'}. Costo unitario estimado: {Number(form.factor_conversion)>0&&form.costo_compra!==''?money(Number(form.costo_compra)/Number(form.factor_conversion)):'—'}</p><label className="flex gap-2 items-center"><input type="checkbox" checked={form.controla_caducidad} onChange={e=>cambiar('controla_caducidad',e.target.checked)}/> Controlar caducidad</label></>}
        <label className="flex gap-2 items-center"><input type="checkbox" checked={form.activo} onChange={e=>cambiar('activo',e.target.checked)}/> Activo</label>
        <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" disabled={saving} onClick={()=>setForm(null)}>Cancelar</button><button className="btn-primary" disabled={saving} type="submit">{saving?'Guardando...':'Guardar'}</button></div>
      </form>
    </Modal>}
  </div>;
}
