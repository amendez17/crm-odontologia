const { Op } = require('sequelize');
function condicionesBusqueda(buscar) {
  if (typeof buscar !== 'string') return {};
  const texto = buscar.trim().replace(/\s+/g,' ').slice(0,200);
  if (!texto) return {};
  const folio = texto.match(/^#\s*(\d+)$/);
  if (folio) {
    const id = Number(folio[1]);
    return { id: Number.isSafeInteger(id) && id <= 2147483647 ? id : -1 };
  }
  const campos = ['$paciente.nombre$', '$paciente.apellido$', '$paciente.dni$', '$doctor.nombre$', '$doctor.apellido$'];
  return { [Op.and]: texto.split(' ').map(palabra => {
    const opciones = campos.map(campo => ({ [campo]: { [Op.like]: '%'+palabra.replace(/[\\%_]/g, c => '\\'+c)+'%' } }));
    if (/^\d+$/.test(palabra) && Number(palabra) <= 2147483647) opciones.push({id:Number(palabra)});
    return { [Op.or]: opciones };
  }) };
}
module.exports = { condicionesBusqueda };
