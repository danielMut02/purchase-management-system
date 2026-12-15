import React from 'react';
import { NavLink, Outlet, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

const App: React.FC = () => {
  const navigate = useNavigate();
  const {user, loading, logout, isAdmin} = useAuth();
  const linkClass = "px-4 py-2 rounded transition-colors block text-gray-200";
  const getNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive 
      ? `bg-copextel-red font-medium text-white ${linkClass}` 
      : `hover:bg-gray-700 ${linkClass}`;

  // Mientras se valida el token con /api/auth/me, evitamos redirigir
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-copextel-gray text-gray-600 font-medium">
        Verificando sesión...
      </div>
    );
  }

  // Si no hay usuario autenticado, mandamos al Login
   if (!user) {
    return <Navigate to="/login" replace />;
   }

  return (
    <div className="flex h-screen bg-copextel-gray">
      {/* Sidebar Gris Oscuro */}
      <aside className="bg-copextel-dark text-white w-64 flex flex-col pt-8 shadow-lg">
        <div className="px-6 pb-8 border-b border-gray-600 flex items-center gap-3">
          <div className="bg-copextel-red p-2 rounded-lg text-white">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-wider leading-tight text-white">COPEXTEL S.A.</h2>
            <p className="text-xs text-gray-400">Portal de Compras</p>
          </div>
        </div>
        <nav className="flex flex-col mt-4 space-y-1 px-3">
          <NavLink to="/" className={getNavLinkClass}>Dashboard</NavLink>
          <NavLink to="/compras" className={getNavLinkClass}>Compras</NavLink>
          <NavLink to="/contratos" className={getNavLinkClass}>Contratos</NavLink>
          <NavLink to="/productos" className={getNavLinkClass}>Productos</NavLink>
          <NavLink to="/catalogos" className={getNavLinkClass}>Catálogos</NavLink>
          {/* Solo visible para administradores */}
          {isAdmin && (
            <NavLink to="/usuarios" className={getNavLinkClass}>Usuarios</NavLink>
          )}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header Rojo */}
        <header className="bg-copextel-red text-white p-4 flex justify-between items-center shadow-md z-10">
          <h1 className="text-2xl font-semibold">Gestión de Suministros</h1>
          
          {/* <-- NUEVO: Contenedor derecho con botón admin, usuario y logout */}
          <div className="flex items-center gap-4">
            
            {/* Solo el rol admin puede subir Excel */}
            {isAdmin && (
              <button 
                onClick={() => navigate('/upload')}
                className="bg-white text-copextel-red font-bold px-4 py-2 rounded shadow hover:bg-gray-100 transition-colors"
              >
                Subir Excel
              </button>
            )}

            {/* Info del usuario logueado */}
            <div className="text-right hidden sm:block">
              <p className="text-xs font-medium leading-tight">{user.email}</p>
              <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${
                isAdmin ? 'bg-red-800 text-red-100' : 'bg-gray-700 text-gray-200'
              }`}>
                {user.role}
              </span>
            </div>

            {/* Botón de cerrar sesión */}
            <button
              onClick={logout}
              className="bg-red-800 hover:bg-red-900 text-white text-sm font-medium px-3 py-1.5 rounded transition-colors border border-red-700"
              title="Cerrar sesión"
            >
              Salir
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default App;