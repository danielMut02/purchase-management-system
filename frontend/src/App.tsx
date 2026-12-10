import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';

const App: React.FC = () => {
  const navigate = useNavigate();

  const linkClass = "px-4 py-2 rounded transition-colors block text-gray-200";
  const getNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive 
      ? `bg-copextel-red font-medium text-white ${linkClass}` 
      : `hover:bg-gray-700 ${linkClass}`;

  return (
    <div className="flex h-screen bg-copextel-gray">
      <aside className="bg-copextel-dark text-white w-64 flex flex-col pt-8 shadow-lg">
        <div className="px-6 pb-8 border-b border-gray-600 flex items-center gap-3">
          <div className="bg-copextel-red p-2 rounded-lg text-white">
            {/* Icono SVG */}
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-wider leading-tight text-white">Copextel</h2>
            <p className="text-xs text-gray-400">Portal de Compras</p>
          </div>
        </div>
        <nav className="flex flex-col mt-4 space-y-1 px-3">
          <NavLink to="/" className={getNavLinkClass}>Dashboard</NavLink>
          <NavLink to="/compras" className={getNavLinkClass}>Compras</NavLink>
          <NavLink to="/contratos" className={getNavLinkClass}>Contratos</NavLink>
          <NavLink to="/productos" className={getNavLinkClass}>Productos</NavLink>
          <NavLink to="/catalogos" className={getNavLinkClass}>Catálogos</NavLink>
        </nav>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-copextel-red text-white p-4 flex justify-between items-center shadow-md z-10">
          <h1 className="text-2xl font-semibold">Gestión de Suministros</h1>
          
          <button 
            onClick={() => navigate('/upload')}
            className="bg-white text-copextel-red font-bold px-4 py-2 rounded shadow hover:bg-gray-100 transition-colors"
          >
            Subir Excel
          </button>
        </header>

        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default App;