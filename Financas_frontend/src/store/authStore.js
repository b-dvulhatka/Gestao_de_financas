import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../lib/api';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      token: null, // (Apenas o access_token)
      user: null,
      
      login: async (email, password) => {
        const params = new URLSearchParams();
        params.append('username', email);
        params.append('password', password);

        // 1. A resposta agora SÓ contém o access_token
        const response = await api.post('/auth/token', params, {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        });

        const { access_token } = response.data;
        api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
        set({ token: access_token });
      },

      logout: async () => {
        try {
          // 2. Tenta fazer o logout na API (limpar o cookie)
          await api.post('/auth/logout');
        } catch (error) {
          console.error("Erro ao fazer logout na API:", error);
        } finally {
          // 3. Limpa o estado do frontend de qualquer forma
          delete api.defaults.headers.common['Authorization'];
          set({ token: null, user: null });
        }
      },
      
      // 4. Nova Ação: setToken (para o interceptor usar)
      setToken: (token) => {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        set({ token: token });
      }
    }),
    {
      name: 'auth-storage', 
    }
  )
);