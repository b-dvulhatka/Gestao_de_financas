import React, { useState, useEffect } from 'react';
import api from '../lib/api';

/**
 * Um componente de modal para editar uma transação.
 * * Props:
 * - transaction: O objeto da transação a ser editada.
 * - accounts: Lista de contas do usuário (para o dropdown).
 * - categories: Lista de categorias do usuário (para o dropdown).
 * - onClose: Função para fechar o modal (chamada ao clicar "Cancelar" ou "X").
 * - onSave: Função para salvar (chamada com a transação atualizada).
 */
export default function EditTransactionModal({ 
  transaction, 
  accounts, 
  categories, 
  onClose, 
  onSave 
}) {
  
  // Estado interno do formulário, inicializado com os dados da transação
  const [formState, setFormState] = useState({ ...transaction });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Atualiza o estado do formulário se a prop 'transaction' mudar
  useEffect(() => {
    // Formata a data para o input tipo 'date' (YYYY-MM-DD)
    const formattedDate = transaction.date 
      ? new Date(transaction.date).toISOString().split('T')[0] 
      : '';
      
    setFormState({
      ...transaction,
      date: formattedDate,
      // Garante que category_id não seja 'null', mas sim uma string vazia para o <select>
      category_id: transaction.category_id || '' 
    });
  }, [transaction]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormState(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // 1. Prepara os dados para a API (PATCH)
      const payload = {
        description: formState.description,
        amount: parseFloat(formState.amount),
        date: formState.date,
        account_id: parseInt(formState.account_id),
        // Converte string vazia de volta para 'null' se "Sem Categoria" for selecionado
        category_id: formState.category_id ? parseInt(formState.category_id) : null,
      };

      // 2. Chama o endpoint PATCH da API
      const response = await api.patch(`/api/transactions/${transaction.id}`, payload);

      // 3. Chama a função onSave (passada por props) com os novos dados
      onSave(response.data); 
      
      setLoading(false);
      onClose(); // Fecha o modal

    } catch (err) {
      console.error("Erro ao atualizar transação:", err);
      setError("Falha ao salvar. Tente novamente.");
      setLoading(false);
    }
  };

  // Impede que o clique dentro do modal feche o modal
  const handleModalContentClick = (e) => {
    e.stopPropagation();
  };

  return (
    // Fundo escuro (Overlay)
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
      onClick={onClose} // Fecha ao clicar fora
    >
      {/* Conteúdo do Modal */}
      <div 
        className="w-full max-w-lg p-6 bg-white rounded-lg shadow-xl"
        onClick={handleModalContentClick}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Editar Transação</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800">&times;</button>
        </div>
        
        {/* Formulário de Edição */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Descrição</label>
            <input
              type="text" name="description"
              value={formState.description || ''} onChange={handleChange}
              className="w-full p-2 border rounded mt-1" required
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Valor</label>
              <input
                type="number" step="0.01" name="amount"
                value={formState.amount || ''} onChange={handleChange}
                className="w-full p-2 border rounded mt-1" required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Data</label>
              <input
                type="date" name="date"
                value={formState.date || ''} onChange={handleChange}
                className="w-full p-2 border rounded mt-1" required
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Conta</label>
            <select
              name="account_id"
              value={formState.account_id || ''} onChange={handleChange}
              className="w-full p-2 border rounded mt-1" required
            >
              {accounts.map(acc => (
                <option key={acc.id} value={acc.id}>{acc.name}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Categoria</label>
            <select
              name="category_id"
              value={formState.category_id || ''} onChange={handleChange}
              className="w-full p-2 border rounded mt-1"
            >
              <option value="">[Sem Categoria]</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>

          {error && <p className="text-red-500 text-center">{error}</p>}
          
          {/* Botões de Ação */}
          <div className="flex justify-end gap-4 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}