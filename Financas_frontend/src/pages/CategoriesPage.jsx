import React, { useEffect, useState } from 'react';
import api from '../lib/api';

export default function CategoriesPage() {
  // Estado para a lista de categorias
  const [categories, setCategories] = useState([]);
  
  // Estado para carregamento e erros
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Estado para o formulário de "Nova Categoria"
  const [newCategoryName, setNewCategoryName] = useState('');
  
  // Estado para o formulário de "Editar Categoria"
  const [editingCategory, setEditingCategory] = useState(null); // (Guarda o objeto { id, name })

  // --- Funções de Busca ---
  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/categories/');
      setCategories(res.data);
    } catch (err) {
      setError('Falha ao buscar categorias.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Busca os dados na montagem do componente
  useEffect(() => {
    fetchData();
  }, []);

  // --- Funções CRUD ---

  // Criar Nova Categoria
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newCategoryName) return;
    
    try {
      const res = await api.post('/api/categories/', { name: newCategoryName });
      setCategories([res.data, ...categories]); // Adiciona no início da lista
      setNewCategoryName(''); // Limpa o campo
      setError(null);
    } catch (err) {
      setError('Falha ao criar categoria.');
      console.error(err);
    }
  };

  // Deletar Categoria
  const handleDelete = async (categoryId) => {
    if (!window.confirm('Tem certeza? Deletar uma categoria não deletará as transações associadas, mas elas ficarão "Sem Categoria".')) {
      return;
    }
    try {
      await api.delete(`/api/categories/${categoryId}`);
      setCategories(categories.filter(cat => cat.id !== categoryId)); // Remove da lista
      setError(null);
    } catch (err) {
      setError('Falha ao deletar categoria.');
      console.error(err);
    }
  };

  // Atualizar Categoria (Passo 2: Submissão do formulário de edição)
  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editingCategory || !editingCategory.name) return;
    
    try {
      const res = await api.patch(`/api/categories/${editingCategory.id}`, { 
        name: editingCategory.name 
      });
      
      // Atualiza a lista local
      setCategories(categories.map(cat => 
        cat.id === editingCategory.id ? res.data : cat
      ));
      
      setEditingCategory(null); // Fecha o formulário de edição
      setError(null);
    } catch (err) {
      setError('Falha ao atualizar categoria.');
      console.error(err);
    }
  };

  // Funções Auxiliares de UI
  
  // Passo 1: Preenche o formulário de edição
  const startEditing = (category) => {
    setEditingCategory({ ...category });
    setNewCategoryName(''); // Limpa o formulário de criação
    setError(null);
  };
  
  // Cancela a edição
  const cancelEditing = () => {
    setEditingCategory(null);
  };

  if (loading) return <div className="p-8 text-center">Carregando...</div>;

  return (
    <>
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Gerenciar Categorias</h1>

      {/* --- Formulários de Criação e Edição --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
        
        {/* Card: Criar Nova Categoria */}
        <div className="p-6 bg-white rounded-lg shadow-lg">
          <h2 className="text-xl font-semibold mb-4">Nova Categoria</h2>
          <form onSubmit={handleCreate} className="flex gap-4">
            <input
              type="text"
              placeholder="Ex: Alimentação"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="flex-1 p-2 border rounded"
              required
            />
            <button type="submit" className="p-2 px-4 bg-indigo-600 text-white rounded hover:bg-indigo-700">
              Criar
            </button>
          </form>
        </div>

        {/* Card: Editar Categoria (só aparece se 'editingCategory' não for null) */}
        {editingCategory && (
          <div className="p-6 bg-white rounded-lg shadow-lg border-2 border-indigo-500">
            <h2 className="text-xl font-semibold mb-4">Editando: {categories.find(c => c.id === editingCategory.id)?.name}</h2>
            <form onSubmit={handleUpdate} className="flex gap-4">
              <input
                type="text"
                value={editingCategory.name}
                onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                className="flex-1 p-2 border rounded"
                required
              />
              <button type="submit" className="p-2 px-4 bg-green-600 text-white rounded hover:bg-green-700">
                Salvar
              </button>
              <button type="button" onClick={cancelEditing} className="p-2 px-4 bg-gray-500 text-white rounded hover:bg-gray-600">
                Cancelar
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Mensagem de Erro Global */}
      {error && <p className="col-span-full text-red-500 text-center mb-4">{error}</p>}

      {/* --- Tabela de Categorias --- */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nome da Categoria</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Ações</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {categories.map(cat => (
              <tr key={cat.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {cat.name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-center space-x-4">
                  <button 
                    onClick={() => startEditing(cat)}
                    className="text-indigo-600 hover:text-indigo-900"
                  >
                    Editar
                  </button>
                  <button 
                    onClick={() => handleDelete(cat.id)}
                    className="text-red-600 hover:text-red-900"
                  >
                    Deletar
                  </button>
                </td>
              </tr>
            ))}
            {categories.length === 0 && (
              <tr>
                <td colSpan="2" className="px-6 py-12 text-center text-gray-500">
                  Nenhuma categoria encontrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}