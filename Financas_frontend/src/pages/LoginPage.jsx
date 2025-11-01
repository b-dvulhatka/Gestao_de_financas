import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom'; // Importa 'Link' para a navegação
import { useAuthStore } from '../store/authStore';

export default function LoginPage() {
  // Estado para os campos do formulário
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Estado para feedback ao usuário
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Ações da nossa store (Zustand)
  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate(); // Hook para redirecionamento

  const handleSubmit = async (e) => {
    e.preventDefault(); // Impede o recarregamento da página
    
    setLoading(true);
    setError(null);

    try {
      // 1. Tenta fazer o login
      await login(email, password);
      
      // 2. Se der certo, navega para o dashboard
      navigate('/');

    } catch (err) {
      // 3. Se der errado, mostra um erro
      setError('Email ou senha inválidos. Tente novamente.');
      console.error(err);
      setLoading(false);
    }
  };

  return (
    // Container principal (centralizado)
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      
      {/* Card de Login */}
      <div className="w-full max-w-md p-8 space-y-6 bg-white rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold text-center text-gray-900">
          Acesse sua Conta
        </h2>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Campo de Email */}
          <div>
            <label 
              htmlFor="email" 
              className="block text-sm font-medium text-gray-700"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 mt-1 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="seu.email@exemplo.com"
            />
          </div>

          {/* Campo de Senha */}
          <div>
            <label 
              htmlFor="password" 
              className="block text-sm font-medium text-gray-700"
            >
              Senha
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 mt-1 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Sua senha"
            />
          </div>

          {/* Mensagem de Erro */}
          {error && (
            <div className="p-3 text-sm text-center text-red-800 bg-red-100 rounded-md">
              {error}
            </div>
          )}

          {/* Botão de Login */}
          <div>
            <button
              type="submit"
              disabled={loading} // Desabilita o botão enquanto carrega
              className="w-full px-4 py-2 font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              {loading ? 'Entrando...' : 'Entrar'}
            </button>
          </div>
          
          {/* --- Link para Registro (Adicionado) --- */}
          <div className="text-sm text-center">
            <p className="text-gray-600">
              Não tem uma conta?{' '}
              <Link to="/register" className="font-medium text-indigo-600 hover:text-indigo-500">
                Registre-se
              </Link>
            </p>
          </div>
          {/* --- Fim do Link para Registro --- */}

        </form>
      </div>
    </div>
  );
}