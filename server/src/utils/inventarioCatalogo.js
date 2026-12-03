const roles = ['administrador', 'recepcionista', 'doctor'];
const puedeConsultar = rol => roles.includes(rol);
const puedeGestionar = rol => rol === 'administrador';
function texto(v, max, requerido = false) {
  if (v == null || v === '') { if (!requerido) return null; throw Error('Campo obligatorio.'); }
  if (typeof v !== 'string' || v.trim().length > max || (requerido && !v.trim())) throw Error('Texto inválido.');
  return v.trim() || null;
}
function decimal(v, positivo = false, opcional = false) {
  if (v == null || v === '') { if (opcional) return null; throw Error('Cantidad obligatoria.'); }
  if (!['string','number'].includes(typeof v) || !/^\d{1,10}(\.\d{1,4})?$/.test(String(v)) || (positivo && Number(v) <= 0)) throw Error('Cantidad inválida.');
  return String(v);
}
function booleano(v, defecto) {
  if (v === undefined) return defecto;
  if (typeof v !== 'boolean') throw Error('Valor booleano inválido.');
  return v;
}
function validarInsumo(b) {
  const proveedor = b.proveedor_id;
  if (proveedor != null && proveedor !== '' && (!/^\d+$/.test(String(proveedor)) || !Number.isSafeInteger(Number(proveedor)) || Number(proveedor) < 1 || Number(proveedor) > 2147483647)) throw Error('Proveedor inválido.');
  return {
    codigo: texto(b.codigo,60,true).toUpperCase(), nombre: texto(b.nombre,150,true),
    categoria: texto(b.categoria,100,true), marca: texto(b.marca,100),
    unidad_compra: texto(b.unidad_compra,40,true), unidad_consumo: texto(b.unidad_consumo,40,true),
    factor_conversion: decimal(b.factor_conversion,true), stock_minimo: decimal(b.stock_minimo ?? 0),
    costo_compra: decimal(b.costo_compra,false,true), proveedor_id: proveedor == null || proveedor === '' ? null : Number(proveedor),
    controla_caducidad: booleano(b.controla_caducidad,false), activo: booleano(b.activo,true)
  };
}
function validarProveedor(b) {
  const email = texto(b.email,150);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Error('Correo inválido.');
  return { nombre: texto(b.nombre,150,true), contacto: texto(b.contacto,150), telefono: texto(b.telefono,40), email, activo: booleano(b.activo,true) };
}
function presentarInsumo(item, rol) {
  const data = { ...item };
  if (!puedeGestionar(rol)) { delete data.costo_compra; delete data.proveedor_id; delete data.proveedor; }
  return data;
}
module.exports = { puedeConsultar, puedeGestionar, validarInsumo, validarProveedor, presentarInsumo };
