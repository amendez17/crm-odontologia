import { io } from 'socket.io-client';

const apiUrl = import.meta.env.VITE_API_URL || 'https://crm-odontologia.onrender.com/api';
const socketUrl = import.meta.env.VITE_SOCKET_URL || apiUrl.replace(/\/api\/?$/, '');
export const tokenActual = () => localStorage.getItem('token') || sessionStorage.getItem('token');
const socket = io(socketUrl, {
  autoConnect: false,
  transports: ['websocket'],
  auth: callback => callback({ token: tokenActual() }),
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 20000
});
let tokenConectado = null;

export function sincronizarSocket() {
  const token = tokenActual();
  if (token !== tokenConectado) {
    socket.disconnect();
    tokenConectado = token;
  }
  if (token && !socket.active && !socket.connected) socket.connect();
}

export function cerrarSocket() {
  tokenConectado = null;
  socket.disconnect();
}

// Avisos sin registros de pacientes. Agrupa eventos próximos y respeta la limpieza.
export function suscribirActualizaciones(eventos, actualizar) {
  let temporizador;
  const recibir = () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(actualizar, 150);
  };
  const nombres = [...new Set([...eventos, 'connect'])];
  nombres.forEach(nombre => socket.on(nombre, recibir));
  return () => {
    clearTimeout(temporizador);
    nombres.forEach(nombre => socket.off(nombre, recibir));
  };
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') sincronizarSocket();
});
window.addEventListener('storage', event => {
  if (event.key === 'token' || event.key === null) sincronizarSocket();
});
export default socket;
