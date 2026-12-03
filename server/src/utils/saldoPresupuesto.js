const centavos = valor => Math.round(Number(valor || 0) * 100);
const totalNetoCentavos = p => Math.max(0, centavos(p.total) - centavos(p.descuento));
const pagadoCentavos = pagos => (pagos || []).reduce((s,p) => s + centavos(p.monto), 0);
const saldoCentavos = (p,pagos = p.pagos) => totalNetoCentavos(p) - pagadoCentavos(pagos);
function estadoPago(p, pagado) {
  if (pagado >= totalNetoCentavos(p)) return 'finalizado';
  if (pagado > 0) return 'en_curso';
  return 'pendiente';
}
module.exports = { centavos, totalNetoCentavos, pagadoCentavos, saldoCentavos, estadoPago };
