import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function RecuperarPassword({ restablecer = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const token = location.hash.slice(1);
  const valido = /^[a-f0-9]{64}$/.test(token);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  async function enviar(e) {
    e.preventDefault();
    if (ocupado) return;
    setMensaje(''); setError('');
    if (restablecer && (!valido || password !== confirmacion)) {
      setError(!valido ? 'Solicita un nuevo enlace.' : 'Las contraseñas no coinciden.'); return;
    }
    setOcupado(true);
    try {
      const { data } = restablecer
        ? await api.post('/auth/reset-password', { token, password })
        : await api.post('/auth/forgot-password', { email });
      if (restablecer) {
        logout();
        navigate('/login', { replace: true, state: { passwordActualizado: true } });
      } else setMensaje(data.message);
    } catch (e) {
      setError(e.response?.data?.error || 'No se pudo completar la solicitud.');
    } finally { setOcupado(false); }
  }
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <h1 className="text-xl font-semibold text-slate-800">{restablecer ? 'Nueva contraseña' : 'Recuperar contraseña'}</h1>
        <p className="mt-2 text-sm text-slate-500">Clínica Dental Almar</p>
        {restablecer && !valido ? (
          <p className="mt-5 text-sm text-red-700">El enlace no es válido. Solicita uno nuevo.</p>
        ) : (
          <form onSubmit={enviar} className="mt-6 space-y-4">
            {restablecer ? <>
              <label className="block text-sm text-slate-700">Nueva contraseña
                <input className="input-field mt-1 w-full" type="password" autoComplete="new-password" minLength={12} value={password} onChange={e => setPassword(e.target.value)} required />
              </label>
              <label className="block text-sm text-slate-700">Confirmar contraseña
                <input className="input-field mt-1 w-full" type="password" autoComplete="new-password" minLength={12} value={confirmacion} onChange={e => setConfirmacion(e.target.value)} required />
              </label>
              <p className="text-xs text-slate-500">Mínimo 12 caracteres, mayúscula, minúscula, número y símbolo.</p>
            </> : (
              <label className="block text-sm text-slate-700">Correo electrónico
                <input className="input-field mt-1 w-full" type="email" autoComplete="email" maxLength={150} value={email} onChange={e => setEmail(e.target.value)} required />
              </label>
            )}
            <button className="w-full rounded-xl bg-[#9b7a25] px-4 py-3 text-white disabled:opacity-50" disabled={ocupado} type="submit">
              {ocupado ? 'Procesando…' : restablecer ? 'Guardar contraseña' : 'Enviar enlace'}
            </button>
          </form>
        )}
        {mensaje && <p role="status" className="mt-4 text-sm text-green-700">{mensaje}</p>}
        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
        <div className="mt-5 flex flex-wrap gap-4 text-sm text-slate-700">
          <Link to="/login" className="underline">Volver al inicio de sesión</Link>
          {restablecer && <Link to="/forgot-password" className="underline">Solicitar otro enlace</Link>}
        </div>
      </section>
    </main>
  );
}
