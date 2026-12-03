import { createContext, useContext, useState, useEffect } from 'react';
import { sincronizarSocket, cerrarSocket } from '../socket';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [loading, setLoading] = useState(true);
  const authenticated = !!usuario;

  useEffect(() => {
    // Buscar token en ambos storages
    const token =
      localStorage.getItem('token') ||
      sessionStorage.getItem('token');

    const userData =
      localStorage.getItem('usuario') ||
      sessionStorage.getItem('usuario');

    if (token && userData) {
      try {
        setUsuario(JSON.parse(userData));
        sincronizarSocket();
      } catch (_) {
        localStorage.removeItem('token');
        localStorage.removeItem('usuario');
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('usuario');
        cerrarSocket();
      }
    }

    setLoading(false);
  }, []);

  // remember = true -> localStorage
  // remember = false -> sessionStorage
  const login = (token, userData, remember = true) => {

    if (remember) {
      localStorage.setItem('token', token);
      localStorage.setItem('usuario', JSON.stringify(userData));

      sessionStorage.removeItem('token');
      sessionStorage.removeItem('usuario');

    } else {
      sessionStorage.setItem('token', token);
      sessionStorage.setItem('usuario', JSON.stringify(userData));

      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
    }

    setUsuario(userData);
    sincronizarSocket();
  };

  const logout = () => {
    // Limpiar ambos
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');

    sessionStorage.removeItem('token');
    sessionStorage.removeItem('usuario');

    cerrarSocket();
    setUsuario(null);
  };

  return (
   <AuthContext.Provider value={{usuario, login, logout, loading, authenticated}}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
