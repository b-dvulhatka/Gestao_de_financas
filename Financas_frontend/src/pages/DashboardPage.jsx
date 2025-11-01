import React, { useEffect, useState, useMemo } from 'react';
import api from '../lib/api';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function DashboardPage() {
  
  // Estados de dados (inalterados)
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // --- 1. NOVO ESTADO PARA O FILTRO DE DATA ---
  // (Padrão: 'thisMonth' - Este Mês)
  const [dateFilter, setDateFilter] = useState('thisMonth');

  // Fetch de dados (inalterado)
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        // (Buscamos TUDO da API, como antes)
        const [accRes, catRes, txRes] = await Promise.all([
          api.get('/api/accounts/'),
          api.get('/api/categories/'),
          api.get('/api/transactions/?limit=1000') // (Aumentamos o limite para garantir que pegamos tudo)
        ]);
        
        setAccounts(accRes.data);
        setCategories(catRes.data);
        setTransactions(txRes.data);

      } catch (err) {
        console.error("Erro ao buscar dados:", err);
        setError("Não foi possível carregar os dados.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // --- 2. useMemo ATUALIZADO (para filtrar) ---
  const { totalBalance, spendingByCategory, filteredTxCount, filterLabel } = useMemo(() => {
    
    // 2.A. Saldo Total (Calculado sobre TODAS as transações, independente do filtro)
    const balance = accounts.reduce((sum, acc) => (sum + parseFloat(acc.initial_balance)), 0);
    const totalBalance = transactions.reduce((sum, tx) => (sum + parseFloat(tx.amount)), balance);

    // 2.B. Lógica de Data para os filtros
    const today = new Date();
    // Início do Mês Atual (ex: 01/11/2025 00:00:00)
    const startThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    // Fim do Mês Atual (ex: 30/11/2025 23:59:59)
    const endThisMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59);
    
    // Início do Mês Passado
    const startLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    // Fim do Mês Passado
    const endLastMonth = new Date(today.getFullYear(), today.getMonth(), 0, 23, 59, 59);

    let filterLabel = "Tudo"; // Label para os títulos

    // 2.C. Filtra as transações com base no estado 'dateFilter'
    const filteredTransactions = transactions.filter(tx => {
        const txDate = new Date(tx.date);
        if (dateFilter === 'thisMonth') {
            filterLabel = "Este Mês";
            return txDate >= startThisMonth && txDate <= endThisMonth;
        }
        if (dateFilter === 'lastMonth') {
            filterLabel = "Mês Passado";
            return txDate >= startLastMonth && txDate <= endLastMonth;
        }
        return true; // 'all'
    });

    // 2.D. Calcula Gastos (baseado nas transações filtradas)
    const categoryMap = new Map(categories.map(cat => [cat.id, cat.name]));
    const spendingMap = new Map();

    filteredTransactions.forEach(tx => { // <-- USA TRANSAÇÕES FILTRADAS
        const amount = parseFloat(tx.amount);
        if (amount < 0) { // Apenas despesas
            let categoryName = "Sem Categoria";
            if (tx.category_id && categoryMap.has(tx.category_id)) {
                categoryName = categoryMap.get(tx.category_id);
            }
            const currentSpending = spendingMap.get(categoryName) || 0;
            spendingMap.set(categoryName, currentSpending + Math.abs(amount));
        }
    });

    const spendingData = Array.from(spendingMap, ([name, value]) => ({ name, value }));

    // 2.E. Contagem de transações filtradas
    const filteredTxCount = filteredTransactions.length;
    
    return { totalBalance, spendingByCategory: spendingData, filteredTxCount, filterLabel };

  }, [accounts, categories, transactions, dateFilter]); // <-- 3. ADICIONA dateFilter às dependências

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF'];

  // --- 4. FUNÇÃO HELPER PARA ESTILIZAR BOTÕES ---
  const getButtonClass = (filterName) =>
    `px-4 py-2 rounded-lg text-sm font-medium ${
      dateFilter === filterName
        ? 'bg-indigo-600 text-white shadow' // Ativo
        : 'bg-white text-gray-700 hover:bg-gray-100' // Inativo
    }`;

  if (loading) return <div className="p-8 text-center">Carregando...</div>;
  if (error) return <div className="p-8 text-center text-red-500">{error}</div>;

  return (
    <>
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Meu Dashboard</h1>
      
      {/* --- 5. BOTÕES DE FILTRO --- */}
      <div className="flex space-x-2 mb-6">
        <button onClick={() => setDateFilter('thisMonth')} className={getButtonClass('thisMonth')}>
          Este Mês
        </button>
        <button onClick={() => setDateFilter('lastMonth')} className={getButtonClass('lastMonth')}>
          Mês Passado
        </button>
        <button onClick={() => setDateFilter('all')} className={getButtonClass('all')}>
          Período Total
        </button>
      </div>

      {/* --- 6. CARDS DE MÉTRICAS (ATUALIZADOS) --- */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3 mb-8">
        
        {/* Card: Saldo Total (Não muda com o filtro) */}
        <div className="p-6 bg-white rounded-lg shadow-lg">
          <h3 className="text-sm font-medium text-gray-500">Saldo Total</h3>
          <p className={`text-3xl font-semibold ${totalBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            R$ {totalBalance.toFixed(2)}
          </p>
        </div>
        
        {/* Card: Total de Contas (Não muda com o filtro) */}
        <div className="p-6 bg-white rounded-lg shadow-lg">
          <h3 className="text-sm font-medium text-gray-500">Contas</h3>
          <p className="text-3xl font-semibold text-gray-800">
            {accounts.length}
          </p>
        </div>

        {/* Card: Total de Transações (Muda com o filtro) */}
        <div className="p-6 bg-white rounded-lg shadow-lg">
          <h3 className="text-sm font-medium text-gray-500">
            Transações ({filterLabel})
          </h3>
          <p className="text-3xl font-semibold text-gray-800">
            {filteredTxCount}
          </p>
        </div>
      </div>

      {/* --- 7. GRÁFICO (ATUALIZADO) --- */}
      <div className="p-6 bg-white rounded-lg shadow-lg">
        <h3 className="mb-4 text-xl font-semibold text-gray-800">
          Gastos por Categoria ({filterLabel})
        </h3>
        <div style={{ width: '100%', height: 400 }}>
          
          {spendingByCategory.length === 0 ? (
            <div className="flex items-center justify-center h-full text-gray-500">
              Nenhuma despesa registrada para o período selecionado.
            </div>
          ) : (
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={spendingByCategory} dataKey="value" nameKey="name"
                  cx="50%" cy="50%" outerRadius={150} fill="#8884d8"
                  label={(entry) => `${entry.name} (R$ ${entry.value.toFixed(2)})`}
                >
                  {spendingByCategory.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `R$ ${value.toFixed(2)}`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}

        </div>
      </div>
    </>
  );
}