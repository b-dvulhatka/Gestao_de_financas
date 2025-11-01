import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import api from './lib/api.js';
import { useAuthStore } from './store/authStore.js';

// --- 1. ADICIONAR ESTA LINHA ---
// Permite que o axios envie cookies (como o refresh_token) para o backend
api.defaults.withCredentials = true;

const token = useAuthStore.getState().token;
if (token) {
  api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);