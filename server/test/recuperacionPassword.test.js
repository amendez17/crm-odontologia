const test = require('node:test');
const assert = require('node:assert/strict');
const { crearServicio, hashToken, VIGENCIA_MS } = require('../src/services/recuperacionPassword');
const password = 'NuevaClave!123';

function escenario() {
  let tiempo = 1700000000000;
  let registro = null;
  const logs = [];
  const usuario = {
    id: 1, email: 'prueba@example.com', activo: true, token_version: 0,
    async save() {}
  };
  // Modelo de prueba en memoria: las transacciones se serializan; no sustituye MySQL.
  let cola = Promise.resolve();
  const sequelize = { transaction(fn) {
    const trabajo = cola.then(() => fn({ LOCK: { UPDATE: 'UPDATE' } }));
    cola = trabajo.catch(() => {});
    return trabajo;
  } };
  const Usuario = {
    async findOne({ where }) { return usuario.activo && where.email === usuario.email ? usuario : null; },
    async findByPk(id) { return id === usuario.id ? usuario : null; }
  };
  const RecuperacionPassword = {
    async upsert(datos) { registro = { ...datos, async destroy() { registro = null; } }; },
    async findOne({ where }) { return registro?.token_hash === where.token_hash ? registro : null; },
    async findByPk(id) { return registro?.usuario_id === id ? registro : null; },
    async destroy({ where }) {
      if (registro?.usuario_id === where.usuario_id && registro.token_hash === where.token_hash) registro = null;
    }
  };
  const servicio = crearServicio({
    sequelize, Usuario, RecuperacionPassword,
    LogActividad: { async create(datos) { logs.push(datos); } },
    ahora: () => tiempo
  });
  return { servicio, usuario, logs, registro: () => registro, avanzar: ms => { tiempo += ms; } };
}

test('emite token aleatorio y persiste solo su hash con vigencia de 15 minutos', async () => {
  const e = escenario();
  const a = await e.servicio.emitir(e.usuario.email);
  assert.match(a.token, /^[a-f0-9]{64}$/);
  assert.equal(e.registro().token_hash, hashToken(a.token));
  assert.notEqual(e.registro().token_hash, a.token);
  assert.equal(e.registro().expira.getTime(), 1700000000000 + VIGENCIA_MS);
});
test('no genera enlaces para usuarios inexistentes, inactivos o datos inválidos', async () => {
  const e = escenario();
  assert.equal(await e.servicio.emitir('otro@example.com'), null);
  assert.equal(await e.servicio.emitir({}), null);
  e.usuario.activo = false;
  assert.equal(await e.servicio.emitir(e.usuario.email), null);
});
test('un enlace nuevo invalida al anterior y no se elimina por un fallo de correo anterior', async () => {
  const e = escenario();
  const a = await e.servicio.emitir(e.usuario.email);
  const b = await e.servicio.emitir(e.usuario.email);
  assert.notEqual(a.token, b.token);
  await e.servicio.cancelar(a);
  assert.equal(await e.servicio.consumir(a.token, password), false);
  assert.equal(await e.servicio.consumir(b.token, password), true);
});
test('el enlace vence exactamente a los 15 minutos', async () => {
  const e = escenario();
  const a = await e.servicio.emitir(e.usuario.email);
  e.avanzar(VIGENCIA_MS);
  assert.equal(await e.servicio.consumir(a.token, password), false);
  assert.equal(e.usuario.token_version, 0);
});
test('el consumo cambia contraseña, revoca sesiones y registra auditoría; no se reutiliza', async () => {
  const e = escenario();
  const a = await e.servicio.emitir(e.usuario.email);
  const resultados = await Promise.all([
    e.servicio.consumir(a.token, password, '127.0.0.1'),
    e.servicio.consumir(a.token, password, '127.0.0.1')
  ]);
  assert.deepEqual(resultados.sort(), [false, true]);
  assert.equal(e.usuario.password, password);
  assert.equal(e.usuario.token_version, 1);
  assert.equal(e.registro(), null);
  assert.equal(e.logs.length, 1);
  assert.equal(e.logs[0].accion, 'password_recuperado');
});
test('rechaza tokens de sesión y contraseñas débiles sin consumir el enlace', async () => {
  const e = escenario();
  const a = await e.servicio.emitir(e.usuario.email);
  assert.equal(await e.servicio.consumir('header.payload.signature', password), false);
  assert.equal(await e.servicio.consumir(a.token, '1234'), false);
  assert.equal(await e.servicio.consumir(a.token, password + 'a'.repeat(73)), false);
  assert.equal(await e.servicio.consumir(a.token, password), true);
});
test('rechaza enlaces si se cambió el correo, versión de sesión o estado de usuario', async () => {
  for (const modificar of [u => { u.email = 'nuevo@example.com'; }, u => { u.token_version++; }, u => { u.activo = false; }]) {
    const e = escenario();
    const a = await e.servicio.emitir(e.usuario.email);
    modificar(e.usuario);
    assert.equal(await e.servicio.consumir(a.token, password), false);
  }
});
