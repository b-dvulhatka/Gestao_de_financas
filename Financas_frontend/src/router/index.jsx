import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

// --- Nossas Páginas ---
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import DashboardPage from '../pages/DashboardPage';
import TransactionsPage from '../pages/TransactionsPage'; 
import CategoriesPage from '../pages/CategoriesPage';
import AccountsPage from '../pages/AccountsPage';
import AIAssistantPage from '../pages/AIAssistantPage'; // <-- 1. IMPORTAR A NOVA PÁGINA

// --- Nosso Layout ---
import MainLayout from '../components/MainLayout';

// Componente de Rota Privada
const PrivateRoute = () => {
  const token = useAuthStore((state) => state.token);
  return token ? <MainLayout /> : <Navigate to="/login" replace />;
};

export const AppRouter = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* === Rotas Públicas === */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        
        {/* === Rotas Privadas (com Layout) === */}
        <Route element={<PrivateRoute />}>
          <Route path="/" element={<DashboardPage />} index /> 
          <Route path="/accounts" element={<AccountsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/ai-assistant" element={<AIAssistantPage />} /> {/* <-- 2. ADICIONAR A NOVA ROTA */}
        </Route>
        
        {/* Redirecionamento padrão */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};