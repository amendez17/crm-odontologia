// Socket.IO: solo avisos de invalidación. Los datos se consultan por REST.
const ROLES = ['administrador', 'doctor', 'recepcionista'];
const EVENTOS = Object.freeze({
  'cita-creada': ['citas:actualizadas', ROLES],
  'cita-editada': ['citas:actualizadas', ROLES],
  'cita-eliminada': ['citas:actualizadas', ROLES],
  'pago-creado': ['pagos:actualizados', ROLES],
  'pago-eliminado': ['pagos:actualizados', ROLES],
  'presupuesto_creado': ['presupuestos:actualizados', ROLES],
  'presupuesto_actualizado': ['presupuestos:actualizados', ROLES],
  'presupuesto_eliminado': ['presupuestos:actualizados', ROLES]
});
const sala = rol => 'personal:' + rol;

async function verificarSesion(token, { jwt, Usuario, secret }) {
  if (typeof token !== 'string' || !token) throw new Error('NO_AUTORIZADO');
  const claims = jwt.verify(token, secret, { algorithms: ['HS256'] });
  // Solo tokens de sesión, nunca tokens de recuperación.
  if (!Number.isSafeInteger(claims.id) || !Number.isSafeInteger(claims.v) ||
      !Number.isFinite(claims.exp) || claims.exp <= Date.now() / 1000 ||
      !ROLES.includes(claims.rol)) throw new Error('NO_AUTORIZADO');
  const usuario = await Usuario.findByPk(claims.id, {
    attributes: ['id', 'rol', 'activo', 'token_version']
  });
  if (!usuario || !usuario.activo || usuario.token_version !== claims.v ||
      usuario.rol !== claims.rol) throw new Error('NO_AUTORIZADO');
  return { id: usuario.id, rol: usuario.rol, exp: claims.exp };
}

function configurarSocketSeguro(io, dependencias) {
  io.use(async (socket, next) => {
    try {
      socket.data.sesion = await verificarSesion(socket.handshake.auth?.token, dependencias);
      next();
    } catch (_) {
      next(new Error('NO_AUTORIZADO'));
    }
  });
  io.on('connection', socket => {
    socket.join(sala(socket.data.sesion.rol));
    let comprobando = false;
    const revisar = async () => {
      if (comprobando || !socket.connected) return;
      comprobando = true;
      try {
        await verificarSesion(socket.handshake.auth?.token, dependencias);
      } catch (_) {
        socket.disconnect(true);
      } finally {
        comprobando = false;
      }
    };
    // Desconecta al vencer el JWT incluso si no hay actividad.
    const restante = Math.max(0, socket.data.sesion.exp * 1000 - Date.now());
    const vencimiento = setTimeout(() => socket.disconnect(true), Math.min(restante, 2147483647));
    const intervalo = setInterval(revisar, 30000);
    socket.once('disconnect', () => {
      clearTimeout(vencimiento);
      clearInterval(intervalo);
    });
  });

  // Mantiene los nombres de las rutas existentes, pero descarta TODO payload.
  // No se entrega el objeto io real a las rutas; eventos desconocidos no salen.
  return Object.freeze({
    emit(evento) {
      if (!Object.prototype.hasOwnProperty.call(EVENTOS, evento)) return false;
      const [aviso, roles] = EVENTOS[evento];
      io.to(roles.map(sala)).emit(aviso);
      return true;
    }
  });
}

module.exports = { verificarSesion, configurarSocketSeguro };
