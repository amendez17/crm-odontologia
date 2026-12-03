const test = require('node:test');
const assert = require('node:assert/strict');
const { verificarSesion, configurarSocketSeguro } = require('../src/middleware/socketSeguro');

const claims = () => ({ id: 7, rol: 'doctor', v: 2, exp: Math.floor(Date.now() / 1000) + 3600 });
function dependencias(payload = claims(), usuario = { id: 7, rol: 'doctor', activo: true, token_version: 2 }) {
  return {
    secret: 'secreto-de-prueba',
    jwt: { verify(token, secret, options) {
      assert.equal(secret, 'secreto-de-prueba');
      assert.deepEqual(options.algorithms, ['HS256']);
      if (token !== 'valido') throw new Error('Firma incorrecta');
      return payload;
    } },
    Usuario: { async findByPk() { return usuario; } }
  };
}

test('acepta una sesión válida del personal', async () => {
  const deps = dependencias();
  const resultado = await verificarSesion('valido', deps);
  assert.equal(resultado.id, 7);
  assert.equal(resultado.rol, 'doctor');
});
test('rechaza ausencia de token, firma incorrecta y tokens de recuperación', async () => {
  await assert.rejects(verificarSesion(undefined, dependencias()));
  await assert.rejects(verificarSesion('incorrecto', dependencias()));
  await assert.rejects(verificarSesion('valido', dependencias({ id: 7, exp: claims().exp })));
});
test('rechaza sesión vencida, rol no autorizado, usuario inactivo y versión revocada', async () => {
  await assert.rejects(verificarSesion('valido', dependencias({ ...claims(), exp: 1 })));
  await assert.rejects(verificarSesion('valido', dependencias({ ...claims(), rol: 'paciente' })));
  await assert.rejects(verificarSesion('valido', dependencias(claims(), { id: 7, rol: 'doctor', activo: false, token_version: 2 })));
  await assert.rejects(verificarSesion('valido', dependencias(claims(), { id: 7, rol: 'doctor', activo: true, token_version: 3 })));
  await assert.rejects(verificarSesion('valido', dependencias(claims(), { id: 7, rol: 'recepcionista', activo: true, token_version: 2 })));
  await assert.rejects(verificarSesion('valido', dependencias(claims(), null)));
});
test('el middleware de conexión bloquea sesiones inválidas', async () => {
  let middleware;
  const io = { use(fn) { middleware = fn; }, on() {}, to() { throw new Error('no emitir'); } };
  configurarSocketSeguro(io, dependencias());
  const rechazado = await new Promise(resolve => middleware({ handshake: { auth: {} }, data: {} }, resolve));
  assert.equal(rechazado.message, 'NO_AUTORIZADO');
  const socket = { handshake: { auth: { token: 'valido' } }, data: {} };
  const aceptado = await new Promise(resolve => middleware(socket, resolve));
  assert.equal(aceptado, undefined);
  assert.equal(socket.data.sesion.rol, 'doctor');
});
test('solo emite avisos autorizados a salas de personal sin payload', () => {
  const emitidos = [];
  const io = { use() {}, on() {}, to(salas) { return { emit(...args) { emitidos.push({ salas, args }); } }; } };
  const avisos = configurarSocketSeguro(io, dependencias());
  for (const evento of ['cita-creada','cita-editada','cita-eliminada','pago-creado','pago-eliminado','presupuesto_creado','presupuesto_actualizado','presupuesto_eliminado']) {
    assert.equal(avisos.emit(evento, { paciente: 'información privada', monto: 900 }), true);
  }
  assert.equal(avisos.emit('desconocido', 'privado'), false);
  assert.equal(avisos.emit('constructor'), false);
  assert.equal(emitidos.length, 8);
  assert.deepEqual(emitidos.map(e => e.args), [
    ['citas:actualizadas'], ['citas:actualizadas'], ['citas:actualizadas'],
    ['pagos:actualizados'], ['pagos:actualizados'],
    ['presupuestos:actualizados'], ['presupuestos:actualizados'], ['presupuestos:actualizados']
  ]);
  emitidos.forEach(e => assert.deepEqual(e.salas, ['personal:administrador','personal:doctor','personal:recepcionista']));
});
