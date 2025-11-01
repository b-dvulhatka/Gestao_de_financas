from sqlalchemy.ext.asyncio import AsyncSession
from app import crud, schemas
from typing import List, Optional

"""
Estas são as funções Python puras.
Elas recebem db e user_id como argumentos normais.
O roteador 'ai.py' será responsável por 'envelopá-las'
com o decorador @tool e fornecer o 'db' e 'user_id' corretos.
"""

async def get_user_categories_tool(db: AsyncSession, user_id: int) -> List[dict]:
    """
    (Função pura) Retorna uma lista de todas as categorias de despesa disponíveis para o usuário.
    Use isso para saber quais categorias você pode aplicar.
    """
    categories = await crud.get_categories_by_user(db=db, user_id=user_id)
    return [schemas.CategoryRead.from_orm(cat).model_dump() for cat in categories]

async def get_user_accounts_tool(db: AsyncSession, user_id: int) -> List[dict]:
    """
    (Função pura) Retorna uma lista de todas as contas financeiras (corrente, cartão) do usuário.
    """
    accounts = await crud.get_accounts_by_user(db=db, user_id=user_id)
    return [schemas.AccountRead.from_orm(acc).model_dump() for acc in accounts]

async def get_recent_transactions_tool(db: AsyncSession, user_id: int, limit: int = 20) -> List[dict]:
    """
    (Função pura) Retorna uma lista das transações mais recentes do usuário, limitadas por 'limit'.
    """
    transactions = await crud.get_transactions_by_user(
        db=db, 
        user_id=user_id, 
        limit=limit
    )
    return [schemas.TransactionRead.from_orm(tx).model_dump() for tx in transactions]

async def get_uncategorized_transactions_tool(db: AsyncSession, user_id: int) -> List[dict]:
    """
    (Função pura) Retorna uma lista de todas as transações que AINDA NÃO têm uma categoria (category_id é nulo).
    Use isso para encontrar transações que precisam de categorização.
    """
    all_transactions = await crud.get_transactions_by_user(
        db=db, 
        user_id=user_id, 
        limit=100
    ) 
    uncategorized = [tx for tx in all_transactions if tx.category_id is None]
    return [schemas.TransactionRead.from_orm(tx).model_dump() for tx in uncategorized]

async def categorize_transaction_tool(
    db: AsyncSession, 
    user_id: int,
    transaction_id: int, 
    category_id: int
) -> str: # <-- Retorna string
    """
    (Função pura) Atualiza uma transação existente, definindo sua 'category_id'.
    Use esta ferramenta para aplicar uma categoria a uma transação.
    Retorna uma string de confirmação.
    """
    # 1. Verifica se a transação pertence ao usuário
    db_transaction = await crud.get_transaction(
        db=db, 
        item_id=transaction_id, 
        user_id=user_id
    )
    if not db_transaction:
        return f"Erro: Transação com ID {transaction_id} não encontrada."
        
    # 2. Verifica se a categoria pertence ao usuário
    db_category = await crud.get_category(
        db=db, 
        item_id=category_id, 
        user_id=user_id
    )
    if not db_category:
        return f"Erro: Categoria com ID {category_id} não encontrada."

    # 3. Cria o schema de atualização
    update_schema = schemas.TransactionUpdate(category_id=category_id)
    
    # 4. Chama o CRUD
    updated_tx = await crud.update_transaction(
        db=db, 
        db_transaction=db_transaction, 
        transaction_in=update_schema
    )
    
    # 5. RETORNA A STRING DE SUCESSO
    return (
        f"Sucesso: A transação ID {updated_tx.id} "
        f"('{updated_tx.description}') foi categorizada como '{db_category.name}'."
    )