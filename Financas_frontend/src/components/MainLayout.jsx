import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

export default function MainLayout() {
  const logout = useAuthStore((state) => state.logout);

  const getNavLinkClass = ({ isActive }) =>
    isActive
      ? 'block py-2 px-4 rounded bg-indigo-600 text-white'
      : 'block py-2 px-4 rounded text-gray-300 hover:bg-gray-700 hover:text-white';

  return (
    <div className="flex flex-col md:flex-row min-h-screen">
      
      {/* --- Sidebar (Menu Lateral) --- */}
      <nav className="w-full md:w-64 bg-gray-800 text-white p-5 flex-shrink-0">
        <h1 className="text-2xl font-bold mb-10 text-center">
          Finanças IA
        </h1>
        
        {/* Links de Navegação */}
        <ul className="space-y-2">
          <li>
            <NavLink to="/" end className={getNavLinkClass}>
              Dashboard
            </NavLink>
          </li>
          <li> {/* <-- 1. ADICIONAR ESTE BLOCO 'li' */}
            <NavLink to="/ai-assistant" className={getNavLinkClass}>
              Assistente IA
            </NavLink>
          </li>
          <li> 
            <NavLink to="/accounts" className={getNavLinkClass}>
              Contas
            </NavLink>
          </li>
          <li>
            <NavLink to="/categories" className={getNavLinkClass}>
              Categorias
            </NavLink>
          </li>
          <li>
            <NavLink to="/transactions" className={getNavLinkClass}>
              Transações
            </NavLink>
          </li>
        </ul>
        
        <button
          onClick={logout}
          className="mt-10 w-full px-4 py-2 font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
        >
          Sair
        </button>
      </nav>

      {/* --- Área de Conteúdo Principal --- */}
      <main className="flex-1 p-4 md:p-8 bg-gray-100 overflow-y-auto">
        {/* A altura do <Outlet> é controlada pela div pai 'min-h-screen'
            e pela altura da página (h-[calc(100vh-4rem)]) */}
        <Outlet /> 
      </main>
    </div>
  );
}