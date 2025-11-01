import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000', 
});

// --- O NOVO INTERCEPTOR ---

// Variável para evitar "loops" de refresh
let isRefreshing = false;
// Fila para guardar requisições que falharam
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  
  (response) => response, // (Sucesso, não faz nada)

  // (Erro)
  async (error) => {
    const originalRequest = error.config;
    
    // 1. Verifica se é um erro 401 (Token Expirado)
    if (error.response?.status === 401 && !originalRequest._retry) {
      
      // Evita o loop (se a própria requisição de refresh falhar)
      if (originalRequest.url === '/auth/refresh') {
        useAuthStore.getState().logout(); // Desiste e desloga
        return Promise.reject(error);
      }
      
      // Se já estamos atualizando, coloca a requisição na fila
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(token => {
          originalRequest.headers['Authorization'] = 'Bearer ' + token;
          return api(originalRequest);
        });
      }

      // Marca como "tentando"
      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // 2. Tenta obter um novo token do backend
        console.log("Axios: Access Token expirado. Tentando /auth/refresh...");
        const response = await api.post('/auth/refresh');
        const { access_token } = response.data;

        // 3. Sucesso! Atualiza a store e o header padrão
        useAuthStore.getState().setToken(access_token);
        
        // 4. Atualiza o header da requisição original
        originalRequest.headers['Authorization'] = `Bearer ${access_token}`;

        // 5. Executa a fila de requisições que falharam
        processQueue(null, access_token);
        
        // 6. Retenta a requisição original
        return api(originalRequest);

      } catch (refreshError) {
        // 7. Falha (Refresh Token também expirou)
        console.error("Axios: Refresh Token inválido. Deslogando.");
        processQueue(refreshError, null);
        useAuthStore.getState().logout();
        
        return Promise.reject(refreshError);
        
      } finally {
        isRefreshing = false;
      }
    }

    // Se não for um 401, apenas rejeita o erro
    return Promise.reject(error);
  }
);

export default api;