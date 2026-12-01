import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { FiMail, FiLock, FiEye, FiEyeOff, FiShield } from 'react-icons/fi';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [remember, setRemember] = useState(true);

  const { login } = useAuth();
  const navigate = useNavigate();
 
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // 🔐 Ruta correcta del backend
      const { data } = await api.post('/auth/login', {
        email,
        password
      });

      // guardar sesión
     login(data.token, data.usuario || null, remember);

      toast.success('Bienvenido 👋');
      navigate('/');

    } catch (err) {
      console.log('ERROR LOGIN:', err.response?.data || err.message);

      toast.error(
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Error al iniciar sesión'
      );

    } finally {
      setLoading(false);
    }
  };
  const [show, setShow] = useState(false);
  return (
  <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-[#101f31] via-[#172D45] to-[#30465d] relative overflow-hidden">

    {/* Fondo suave tipo Apple */}
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-slate-200/20 rounded-full blur-3xl" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-slate-200/20 rounded-full blur-3xl" />
      <div className="absolute top-1/3 left-1/3 w-72 h-72 bg-[#c9a227]/10 rounded-full blur-3xl" />
    </div>

    {/* Card principal */}
    {/* Contenedor */} <div className="relative w-full max-w-md sm:max-w-lg animate-slide-up px-2 flex flex-col items-center">
      <div className="bg-white rounded-[2rem] shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-white/40 p-6 sm:p-8">

        {/* Logo */}
        <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 rounded-3xl flex items-center justify-center bg-gradient-to-br from-slate-100 via-slate-200 to-slate-100 shadow-lg border border-slate-300/40 relative overflow-hidden">
  
  <div className="absolute inset-0 bg-white/40 blur-xl" />

  <img
    src="/logo_clinica-removebg-preview.png"
    alt="Clinica Dental Almar"
    className="w-10 h-10 sm:w-14 sm:h-14 object-contain relative z-10"
  />
</div>
<div className="w-20 h-[2px] mx-auto bg-gradient-to-r from-transparent via-[#c9a227] to-transparent my-3 opacity-60" />
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#172D45] text-center">
  Clínica Dental <span className="text-[#8b682b]">Almar</span>
</h1>

        <p className="text-slate-500 text-xs sm:text-sm mt-1 text-center">
          Sistema de gestión odontológica
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5 mt-6">

          <div>
  <label className="block text-sm font-medium text-slate-600 mb-2 flex items-center gap-2">
    <FiMail className="text-[#8b682b]" />
    Email
  </label>

  <div className="relative">
    <FiMail className="absolute left-3 top-3.5 text-[#8b682b]/70" />

    <input
      type="email"
      value={email}
      onChange={(e) => setEmail(e.target.value)}
      className="w-full bg-white/80 border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-sm sm:text-base outline-none focus:border-[#708ca8] focus:ring-2 focus:ring-[#30465d]/20 transition"
      placeholder="user@clinica.com"
      required
    />
  </div>
</div>

          <div>
  <label className="block text-sm font-medium text-slate-600 mb-2 flex items-center gap-2">
    <FiLock className="text-[#8b682b]" />
    Contraseña
  </label>

  <div className="relative">
    <FiLock className="absolute left-3 top-3.5 text-[#8b682b]/70" />

    <input
      type={show ? 'text' : 'password'}
      value={password}
      onChange={(e) => setPassword(e.target.value)}
      className="w-full bg-white/80 border border-slate-200 rounded-xl pl-10 pr-10 py-3 text-sm sm:text-base  outline-none focus:border-[#708ca8] focus:ring-2 focus:ring-[#30465d]/20 transition"
      placeholder="••••••••"
      required
    />
    <div className="flex items-center justify-between text-sm">
  
  <label className="flex items-center gap-2 cursor-pointer text-slate-600">
    <input
      type="checkbox"
      checked={remember}
      onChange={(e) => setRemember(e.target.checked)}
      className="w-4 h-4 accent-[#172D45]"
    />
    Recordarme
  </label>


</div>

    <button
      type="button"
      onClick={() => setShow(!show)}
      className="absolute right-3 top-3.5 text-slate-500 hover:text-[#8b682b] transition"
    >
      {show ? <FiEyeOff /> : <FiEye />}
    </button>
  </div>
</div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 sm:py-3.5 rounded-2xl font-medium text-white transition-all shadow-md hover:shadow-xl active:scale-[0.98]
            bg-gradient-to-r from-[#172D45] to-[#30465d] hover:opacity-90 disabled:opacity-50"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Ingresando...
              </span>
            ) : (
              "Iniciar sesión"
            )}
          </button>
        </form>

       <div className="mt-6 text-center">
          <p className="text-xs text-slate-400 flex items-center justify-center gap-2">
             Acceso Seguro <FiShield className="text-[#8b682b]" />
          </p>
        </div>

      </div>
    </div>
    {/* Footer */}
        {/* Footer exterior */}
<div className="mt-8 text-center">
  <p className="text-xs text-slate-200 flex items-center justify-center gap-2">
    <FiShield className="text-[#8b682b]" />
    Clínica Dental • Sistema seguro de gestión odontológica
  </p>
</div>
  </div>
     
);
}
