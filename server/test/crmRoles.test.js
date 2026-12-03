const { test } = require('node:test');
const assert = require('node:assert/strict');
const { esCRM } = require('../src/middleware/auth');

for (const rol of ['administrador', 'recepcionista', 'doctor', 'otro', undefined]) {
  test('acceso CRM: ' + String(rol), () => {
    let siguiente = false;
    let estado;
    const req = { usuario: rol === undefined ? undefined : { rol } };
    const res = { status(codigo) { estado = codigo; return this; }, json() { return this; } };
    esCRM(req, res, () => { siguiente = true; });
    const permitido = ['administrador', 'recepcionista'].includes(rol);
    assert.equal(siguiente, permitido);
    assert.equal(estado, permitido ? undefined : 403);
  });
}
