import os
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Annotated
from pydantic import BaseModel
import json
from decimal import Decimal
from datetime import datetime

from app import schemas, models
from app.database import get_db
from app.security import get_current_user

from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.messages import HumanMessage, AIMessage, ToolMessage, SystemMessage
from langchain_core.tools import tool

# --- Importações das Ferramentas ---
from app.ai import tools as raw_tools # Importamos nossas funções puras

# Tipo anotado para o usuário logado
CurrentUser = Annotated[models.User, Depends(get_current_user)]

router = APIRouter(
    prefix="/api/ai",
    tags=["Inteligência Artificial"],
    dependencies=[Depends(get_current_user)] 
)

# --- 1. ATUALIZAR OS SCHEMAS DE ENTRADA ---
class ChatMessage(BaseModel):
    """Schema para uma única mensagem enviada pelo frontend"""
    sender: str  # Será 'human' ou 'ai'
    text: str

class AIPrompt(BaseModel):
    """O payload do frontend agora envia a lista inteira de mensagens"""
    messages: List[ChatMessage]

class CustomJSONEncoder(json.JSONEncoder):
    """Ensina o json.dumps a converter Decimal e datetime"""
    def default(self, obj):
        if isinstance(obj, Decimal):
            return str(obj) # Converte Decimal para string
        if isinstance(obj, datetime):
            return obj.isoformat() # Converte datetime para string ISO
        return super(CustomJSONEncoder, self).default(obj)

llm = ChatOpenAI(model="gpt-4o", temperature=0)


# --- 2. DEFINIR O SYSTEM_PROMPT (Instrução do Sistema) ---
SYSTEM_PROMPT = (
    "Você é um assistente financeiro pessoal. Você é prestativo, educado e muito bom em analisar dados. "
    "Você SÓ pode responder a perguntas sobre as finanças do usuário. "
    "Recuse educadamente qualquer pedido fora desse escopo. "
    "Ao usar ferramentas, use o 'português' para filtros, se possível. "
    "Seja conciso em suas respostas."
)

@router.post("/invoke", response_model=str)
async def invoke_agent(
    # --- 3. USAR O NOVO PAYLOAD (AIPrompt com 'messages') ---
    payload: AIPrompt, 
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db)
):
    """
    Invoca o Agente de IA (Abordagem Tool Calling) com um prompt do usuário.
    """
    
    @tool
    async def get_my_categories() -> List[dict]:
        """Retorna uma lista de todas as categorias de despesa disponíveis para o usuário."""
        return await raw_tools.get_user_categories_tool(db=db, user_id=current_user.id)
    
    @tool
    async def get_my_accounts() -> List[dict]:
        """Retorna uma lista de todas as contas financeiras (corrente, cartão) do usuário."""
        return await raw_tools.get_user_accounts_tool(db=db, user_id=current_user.id)
        
    @tool
    async def get_my_recent_transactions(limit: int = 20) -> List[dict]:
        """Retorna uma lista das transações mais recentes do usuário, limitadas por 'limit'."""
        return await raw_tools.get_recent_transactions_tool(db=db, user_id=current_user.id, limit=limit)

    @tool
    async def get_my_uncategorized_transactions() -> List[dict]:
        """Retorna uma lista de transações que AINDA NÃO têm uma categoria."""
        return await raw_tools.get_uncategorized_transactions_tool(db=db, user_id=current_user.id)

    @tool
    async def categorize_my_transaction(transaction_id: int, category_id: int) -> str:
        """Atualiza uma transação, definindo sua 'category_id'."""
        return await raw_tools.categorize_transaction_tool(
            db=db, 
            user_id=current_user.id, 
            transaction_id=transaction_id, 
            category_id=category_id
        )
    
    agent_tools = [
        get_my_categories,
        get_my_accounts,
        get_my_recent_transactions,
        get_my_uncategorized_transactions,
        categorize_my_transaction,
    ]
    
    # --- Ligar o LLM às Ferramentas ---
    llm_with_tools = llm.bind_tools(agent_tools)
    
    # --- 4. O "Loop do Agente" (ATUALIZADO PARA USAR O PAYLOAD) ---
    
    # Constrói o histórico de chat no formato LangChain
    chat_history = [SystemMessage(content=SYSTEM_PROMPT)]
    for msg in payload.messages:
        if msg.sender == 'human':
            chat_history.append(HumanMessage(content=msg.text))
        elif msg.sender == 'ai':
            chat_history.append(AIMessage(content=msg.text))
            
    # O 'payload.messages' já contém a última pergunta do usuário,
    # então o 'chat_history' está pronto para ser enviado.
    
    try:
        # --- Primeira Chamada (LLM decide se usa uma ferramenta) ---
        print("Invocando LLM (1ª chamada)...")
        # O histórico completo (com a nova pergunta no final) é enviado
        response_message = await llm_with_tools.ainvoke(chat_history)
        chat_history.append(response_message)
        
        # --- Execução da Ferramenta (LOOP) ---
        while response_message.tool_calls:
            print(f"LLM decidiu chamar {len(response_message.tool_calls)} ferramenta(s)...")
            tool_call_results = [] 

            for tool_call in response_message.tool_calls:
                tool_name = tool_call["name"]
                tool_args = tool_call["args"] 
                
                selected_tool = next((t for t in agent_tools if t.name == tool_name), None)

                if not selected_tool:
                    raise HTTPException(status_code=500, detail=f"LLM tentou chamar uma ferramenta desconhecida: {tool_name}")

                print(f"Executando ferramenta: {tool_name} com args: {tool_args}")
                
                try:
                    tool_result = await selected_tool.ainvoke(tool_args)
                    
                    if isinstance(tool_result, (dict, list)):
                        tool_result_str = json.dumps(
                            tool_result, 
                            ensure_ascii=False, 
                            cls=CustomJSONEncoder
                        )
                    else:
                        tool_result_str = str(tool_result) 
                
                except Exception as e:
                    print(f"Erro na execução da ferramenta {tool_name}: {e}")
                    tool_result_str = f"Erro ao executar a ferramenta {tool_name}: {e}"

                tool_call_results.append(ToolMessage(
                    content=tool_result_str, 
                    tool_call_id=tool_call["id"]
                ))

            chat_history.extend(tool_call_results)

            print("Invocando LLM (Próxima chamada) com o(s) resultado(s) da(s) ferramenta(s)...")
            response_message = await llm_with_tools.ainvoke(chat_history)
            chat_history.append(response_message)
        
        print("Nenhuma ferramenta chamada. Retornando resposta direta.")
        return response_message.content

    except Exception as e:
        print(f"Erro ao invocar agente: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erro do Agente de IA: {e}"
        )