import React, { useEffect, useState } from 'react';
import api from '../lib/api';

const INITIAL_FORM_STATE = {
  name: '',
  type: 'Conta Corrente',
  initial_balance: '0.00',
};

export default function AccountsPage() {
  // Estado para a lista de contas
  const [accounts, setAccounts] = useState([]);
  
  // Estado para carregamento e erros
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Estado para o formulário de "Nova Conta"
  const [newAccountForm, setNewAccountForm] = useState(INITIAL_FORM_STATE);
  
  // Estado para o formulário de "Editar Conta"
  const [editingAccount, setEditingAccount] = useState(null); // (Guarda o objeto { id, name, type, ... })

  // --- Funções de Busca ---
  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/accounts/');
      setAccounts(res.data);
    } catch (err) {
      setError('Falha ao buscar contas.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Busca os dados na montagem do componente
  useEffect(() => {
    fetchData();
  }, []);

  // --- Handlers de Formulário ---
  const handleNewFormChange = (e) => {
    const { name, value } = e.target;
    setNewAccountForm(prev => ({ ...prev, [name]: value }));
  };

  const handleEditFormChange = (e) => {
    if (!editingAccount) return;
    const { name, value } = e.target;
    setEditingAccount(prev => ({ ...prev, [name]: value }));
  };

  // --- Funções CRUD ---

  // Criar Nova Conta
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newAccountForm.name || !newAccountForm.type) {
        setError("Nome e Tipo são obrigatórios.");
        return;
    }
    
    try {
      const payload = {
        ...newAccountForm,
        initial_balance: parseFloat(newAccountForm.initial_balance) || 0
      };
      const res = await api.post('/api/accounts/', payload);
      
      setAccounts([res.data, ...accounts]); // Adiciona no início da lista
      setNewAccountForm(INITIAL_FORM_STATE); // Limpa o formulário
      setError(null);
    } catch (err) {
      setError('Falha ao criar conta.');
      console.error(err);
    }
  };

  // Deletar Conta
  const handleDelete = async (accountId) => {
    if (!window.confirm('TEM CERTEZA? Deletar uma conta também DELETARÁ TODAS AS TRANSAÇÕES associadas a ela. Esta ação é irreversível.')) {
      return;
    }
    try {
      await api.delete(`/api/accounts/${accountId}`);
      setAccounts(accounts.filter(acc => acc.id !== accountId)); // Remove da lista
      setError(null);
    } catch (err) {
      setError('Falha ao deletar conta. Verifique se ela não está sendo usada.');
      console.error(err);
    }
  };

  // Atualizar Conta (Submissão)
  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editingAccount || !editingAccount.name || !editingAccount.type) return;
    
    try {
      const payload = {
        name: editingAccount.name,
        type: editingAccount.type,
        initial_balance: parseFloat(editingAccount.initial_balance) || 0
      };
      
      const res = await api.patch(`/api/accounts/${editingAccount.id}`, payload);
      
      // Atualiza a lista local
      setAccounts(accounts.map(acc => 
        acc.id === editingAccount.id ? res.data : acc
      ));
      
      setEditingAccount(null); // Fecha o formulário de edição
      setError(null);
    } catch (err) {
      setError('Falha ao atualizar conta.');
      console.error(err);
    }
  };

  // --- Funções Auxiliares de UI ---
  
  // Preenche o formulário de edição
  const startEditing = (account) => {
    // Converte 'initial_balance' de volta para string para o input
    setEditingAccount({ ...account, initial_balance: String(account.initial_balance) });
    setNewAccountForm(INITIAL_FORM_STATE); // Limpa o formulário de criação
    setError(null);
  };
  
  // Cancela a edição
  const cancelEditing = () => {
    setEditingAccount(null);
  };

  if (loading) return <div className="p-8 text-center">Carregando...</div>;

  return (
    <>
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Gerenciar Contas</h1>

      {/* --- Formulários de Criação e Edição --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
        
        {/* Card: Criar Nova Conta */}
        <div className="p-6 bg-white rounded-lg shadow-lg">
          <h2 className="text-xl font-semibold mb-4">Nova Conta</h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Nome</label>
              <input
                type="text" name="name" placeholder="Ex: Conta Corrente BB"
                value={newAccountForm.name} onChange={handleNewFormChange}
                className="w-full p-2 border rounded mt-1" required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Tipo</label>
              <input
                type="text" name="type" placeholder="Ex: Conta Corrente, Cartão"
                value={newAccountForm.type} onChange={handleNewFormChange}
                className="w-full p-2 border rounded mt-1" required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Saldo Inicial</label>
              <input
                type="number" step="0.01" name="initial_balance"
                value={newAccountForm.initial_balance} onChange={handleNewFormChange}
                className="w-full p-2 border rounded mt-1" required
              />
            </div>
            <button type="submit" className="w-full p-2 px-4 bg-indigo-600 text-white rounded hover:bg-indigo-700">
              Criar Conta
            </button>
          </form>
        </div>

        {/* Card: Editar Conta (só aparece se 'editingAccount' não for null) */}
        {editingAccount && (
          <div className="p-6 bg-white rounded-lg shadow-lg border-2 border-indigo-500">
            <h2 className="text-xl font-semibold mb-4">Editando: {editingAccount.name}</h2>
            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Nome</label>
                <input
                  type="text" name="name"
                  value={editingAccount.name} onChange={handleEditFormChange}
                  className="w-full p-2 border rounded mt-1" required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Tipo</label>
                <input
                  type="text" name="type"
                  value={editingAccount.type} onChange={handleEditFormChange}
                  className="w-full p-2 border rounded mt-1" required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Saldo Inicial</label>
                <input
                  type="number" step="0.01" name="initial_balance"
                  value={editingAccount.initial_balance} onChange={handleEditFormChange}
                  className="w-full p-2 border rounded mt-1" required
                />
              </div>
              <div className="flex gap-4">
                <button type="submit" className="flex-1 p-2 px-4 bg-green-600 text-white rounded hover:bg-green-700">
                  Salvar
                </button>
                <button type="button" onClick={cancelEditing} className="flex-1 p-2 px-4 bg-gray-500 text-white rounded hover:bg-gray-600">
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Mensagem de Erro Global */}
      {error && <p className="col-span-full text-red-500 text-center mb-4">{error}</p>}

      {/* --- Tabela de Contas --- */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nome</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Saldo Inicial</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Ações</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {accounts.map(acc => (
              <tr key={acc.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {acc.name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                  {acc.type}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-gray-800">
                  R$ {parseFloat(acc.initial_balance).toFixed(2)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-center space-x-4">
                  <button 
                    onClick={() => startEditing(acc)}
                    className="text-indigo-600 hover:text-indigo-900"
                  >
                    Editar
                  </button>
                  <button 
                    onClick={() => handleDelete(acc.id)}
                    className="text-red-600 hover:text-red-900"
                  >
                    Deletar
                  </button>
                </td>
              </tr>
            ))}
            {accounts.length === 0 && (
              <tr>
                <td colSpan="4" className="px-6 py-12 text-center text-gray-500">
                  Nenhuma conta encontrada. Crie uma no formulário acima.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}