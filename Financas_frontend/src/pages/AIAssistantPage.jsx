import React, { useState, useEffect, useRef } from 'react';
import api from '../lib/api';

export default function AIAssistantPage() {
  // O estado das mensagens agora pode incluir um flag 'isError'
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: 'Olá! Sou seu assistente financeiro. Como posso ajudar hoje? (Ex: "Quais transações não estão categorizadas?")',
      isError: false,
    }
  ]);
  
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  // O 'error' state não é mais necessário, vamos colocá-lo no chat
  // const [error, setError] = useState(null); 

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input || isLoading) return;

    // 1. Cria a nova mensagem do usuário
    const userMessage = { sender: 'human', text: input, isError: false };
    
    // 2. Cria a lista de mensagens *antes* de atualizar o estado
    const newMessages = [...messages, userMessage];
    
    setMessages(newMessages); // Atualiza a UI imediatamente
    setInput('');
    setIsLoading(true);

    // 3. Filtra as mensagens para enviar à API
    // (Remove a saudação inicial e quaisquer mensagens de erro anteriores)
    const payloadMessages = newMessages
      .filter(msg => !msg.isError) // Filtra mensagens de erro
      .map(msg => ({
          sender: msg.sender,
          text: msg.text
      }));
      
    // Remove a saudação inicial da API (índice 0) se ela ainda estiver lá
    if (payloadMessages.length > 0 && payloadMessages[0].sender === 'ai') {
        payloadMessages.shift();
    }

    try {
      // 4. Envia o histórico completo de mensagens
      const response = await api.post('/api/ai/invoke', {
        messages: payloadMessages // Envia o array de mensagens
      });
      
      // 5. Adiciona a resposta da IA
      const aiMessage = { sender: 'ai', text: response.data, isError: false };
      setMessages(prev => [...prev, aiMessage]);

    } catch (err) {
      console.error("Erro ao invocar agente:", err);
      const errorMessage = "Desculpe, não consegui processar sua solicitação.";
      
      // 6. Adiciona uma mensagem de erro na UI (marcada com 'isError')
      setMessages(prev => [...prev, { sender: 'ai', text: errorMessage, isError: true }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      
      <h1 className="text-3xl font-bold text-gray-800 mb-6">
        Assistente de IA
      </h1>

      {/* --- Área de Mensagens --- */}
      <div className="flex-1 overflow-y-auto p-4 bg-white rounded-lg shadow-lg space-y-4">
        {messages.map((msg, index) => (
          <div 
            key={index} 
            className={`flex ${msg.sender === 'human' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-xs lg:max-w-md px-4 py-3 rounded-xl ${
                msg.sender === 'human'
                  ? 'bg-indigo-600 text-white'
                  : msg.isError // 7. Estilo de Erro
                  ? 'bg-red-100 text-red-700 border border-red-300' 
                  : 'bg-gray-200 text-gray-800'
              }`}
            >
              <p className="whitespace-pre-wrap">{msg.text}</p>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="px-4 py-3 rounded-xl bg-gray-200 text-gray-800">
              <p className="italic animate-pulse">Pensando...</p>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* --- Formulário de Input (inalterado) --- */}
      <form onSubmit={handleSubmit} className="mt-6 flex">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Digite sua mensagem..."
          disabled={isLoading}
          className="flex-1 p-3 border rounded-l-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button
          type="submit"
          disabled={isLoading}
          className="px-6 py-3 bg-indigo-600 text-white rounded-r-lg hover:bg-indigo-700 disabled:opacity-50"
        >
          Enviar
        </button>
      </form>
    </div>
  );
}