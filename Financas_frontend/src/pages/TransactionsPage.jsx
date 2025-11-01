import React, { useEffect, useState } from 'react';
import api from '../lib/api';
import EditTransactionModal from '../components/EditTransactionModal'; // <-- 1. IMPORTAR O MODAL

const today = new Date().toISOString().split('T')[0];

export default function TransactionsPage() {
  // ... (Estados de transactions, accounts, categories, loading, error permanecem iguais) ...
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Estado para o formulário de Nova Transação (inalterado)
  const [formState, setFormState] = useState({
    description: '',
    amount: '',
    date: today,
    account_id: '',
    category_id: '',
  });
  
  // --- 2. NOVO ESTADO PARA CONTROLAR O MODAL ---
  // Guarda a transação que está sendo editada. Se 'null', o modal fica fechado.
  const [editingTransaction, setEditingTransaction] = useState(null);

  // ... (Função fetchData inalterada) ...
  const fetchData = async () => {
    try {
      setLoading(true);
      const [txRes, accRes, catRes] = await Promise.all([
        api.get('/api/transactions/'),
        api.get('/api/accounts/'),
        api.get('/api/categories/'),
      ]);
      setTransactions(txRes.data);
      setAccounts(accRes.data);
      setCategories(catRes.data);

      if (accRes.data.length > 0 && !formState.account_id) {
        setFormState(prev => ({ ...prev, account_id: accRes.data[0].id }));
      }
    } catch (err) {
      setError('Falha ao buscar dados.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ... (handleFormChange e handleCreate inalterados) ...
  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormState(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError(null);
    if (!formState.description || !formState.amount || !formState.account_id) {
      setError('Descrição, Valor e Conta são obrigatórios.');
      return;
    }
    try {
      const newTransaction = {
        ...formState,
        amount: parseFloat(formState.amount),
        category_id: formState.category_id ? parseInt(formState.category_id) : null,
      };
      const response = await api.post('/api/transactions/', newTransaction);
      setTransactions([response.data, ...transactions]); // Adiciona no topo
      setFormState(prev => ({
        ...prev,
        description: '',
        amount: '',
        date: today,
        category_id: '',
      }));
    } catch (err) {
      setError('Falha ao criar transação.');
      console.error(err);
    }
  };
  
  // ... (handleDelete inalterado) ...
  const handleDelete = async (transactionId) => {
    if (!window.confirm('Tem certeza que deseja deletar esta transação?')) {
      return;
    }
    try {
      await api.delete(`/api/transactions/${transactionId}`);
      setTransactions(transactions.filter(tx => tx.id !== transactionId));
    } catch (err) {
      setError('Falha ao deletar transação.');
      console.error(err);
    }
  };

  // --- 3. NOVA FUNÇÃO CHAMADA PELO MODAL QUANDO SALVA ---
  const handleSaveEdit = (updatedTransaction) => {
    // Atualiza a lista de transações com o item modificado
    setTransactions(transactions.map(tx => 
      tx.id === updatedTransaction.id ? updatedTransaction : tx
    ));
    setEditingTransaction(null); // Fecha o modal
  };

  if (loading) return <div className="p-8 text-center">Carregando...</div>;

  return (
    <>
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Gerenciar Transações</h1>

      {/* --- Formulário de Nova Transação (inalterado) --- */}
      <div className="p-6 bg-white rounded-lg shadow-lg mb-8">
        {/* ... (Todo o formulário de criação permanece o mesmo) ... */}
        <h2 className="text-xl font-semibold mb-4">Adicionar Nova Transação</h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <input
            type="text" name="description" placeholder="Descrição"
            value={formState.description} onChange={handleFormChange}
            className="col-span-1 lg:col-span-2 p-2 border rounded" required
          />
          <input
            type="number" step="0.01" name="amount" placeholder="Valor (ex: -19.99)"
            value={formState.amount} onChange={handleFormChange}
            className="col-span-1 p-2 border rounded" required
          />
          <input
            type="date" name="date"
            value={formState.date} onChange={handleFormChange}
            className="col-span-1 p-2 border rounded"
          />
          <select
            name="account_id" value={formState.account_id} onChange={handleFormChange}
            className="col-span-1 p-2 border rounded" required
          >
            {accounts.map(acc => (
              <option key={acc.id} value={acc.id}>{acc.name}</option>
            ))}
          </select>
          <select
            name="category_id" value={formState.category_id} onChange={handleFormChange}
            className="col-span-1 p-2 border rounded"
          >
            <option value="">[Sem Categoria]</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
          <button type="submit" className="col-span-1 md:col-span-3 lg:col-span-5 p-2 bg-indigo-600 text-white rounded hover:bg-indigo-700">
            Adicionar
          </button>
          {error && <p className="col-span-full text-red-500 text-center">{error}</p>}
        </form>
      </div>

      {/* --- Tabela de Transações Recentes (Atualizada) --- */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Data</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Descrição</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Categoria</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Valor</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Ações</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {transactions.map(tx => {
              const category = categories.find(c => c.id === tx.category_id);
              const amount = parseFloat(tx.amount);
              
              return (
                <tr key={tx.id}>
                  {/* ... (td de Data, Descrição, Categoria, Valor inalterados) ... */}
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {new Date(tx.date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {tx.description}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {category ? category.name : <span className="italic">N/A</span>}
                  </td>
                  <td className={`px-6 py-4 whitespace-nowrap text-sm text-right font-medium ${amount < 0 ? 'text-red-600' : 'text-green-600'}`}>
                    R$ {amount.toFixed(2)}
                  </td>
                  
                  {/* --- 4. COLUNA DE AÇÕES ATUALIZADA --- */}
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-center space-x-4">
                    <button 
                      onClick={() => setEditingTransaction(tx)} // <-- ABRE O MODAL
                      className="text-indigo-600 hover:text-indigo-900"
                    >
                      Editar
                    </button>
                    <button 
                      onClick={() => handleDelete(tx.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      Deletar
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      
      {/* --- 5. RENDERIZAÇÃO CONDICIONAL DO MODAL --- */}
      {/* Se 'editingTransaction' não for nulo, renderiza o modal */}
      {editingTransaction && (
        <EditTransactionModal
          transaction={editingTransaction}
          accounts={accounts}
          categories={categories}
          onClose={() => setEditingTransaction(null)} // Função para fechar
          onSave={handleSaveEdit} // Função para salvar
        />
      )}
    </>
  );
}