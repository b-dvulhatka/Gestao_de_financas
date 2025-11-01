from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Annotated, Callable

from app import crud, schemas, models
from app.database import get_db
from app.security import get_current_user

router = APIRouter(
    prefix="/api",
    tags=["Finanças"],
    dependencies=[Depends(get_current_user)] 
)

# Tipo anotado para o usuário logado
CurrentUser = Annotated[models.User, Depends(get_current_user)]

# --- Função Helper de Verificação ---
async def get_db_item_or_404(
    db: AsyncSession, 
    user_id: int, 
    crud_function: Callable,
    **id_kwargs # <- 1. Aceita kwargs (ex: account_id=1)
):
    """Busca um item do DB que pertence ao usuário ou levanta 404"""
    
    # 2. Repassa os kwargs para a função crud
    db_item = await crud_function(db=db, user_id=user_id, **id_kwargs) 
    
    if db_item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item não encontrado ou não pertence a este usuário."
        )
    return db_item


@router.get("/users/me", response_model=schemas.UserRead)
async def read_users_me(current_user: CurrentUser):
    return current_user

# --- Endpoints de Contas (Accounts) ---

@router.post("/accounts/", response_model=schemas.AccountRead, status_code=status.HTTP_201_CREATED)
async def create_account(
    account: schemas.AccountCreate,
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db)
):
    return await crud.create_user_account(db=db, account=account, user_id=current_user.id)

@router.get("/accounts/", response_model=List[schemas.AccountRead])
async def read_accounts(
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db)
):
    return await crud.get_accounts_by_user(db=db, user_id=current_user.id)

@router.get("/accounts/{account_id}", response_model=schemas.AccountRead)
async def read_account(
    account_id: int,
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db)
):
    # 3. Passa o ID como um argumento de palavra-chave
    return await get_db_item_or_404(
        db, current_user.id, crud.get_account, item_id=account_id
    )

@router.patch("/accounts/{account_id}", response_model=schemas.AccountRead)
async def update_account(
    account_id: int,
    account_in: schemas.AccountUpdate,
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db)
):
    db_account = await get_db_item_or_404(
        db, current_user.id, crud.get_account, item_id=account_id
    )
    return await crud.update_account(db=db, db_account=db_account, account_in=account_in)

@router.delete("/accounts/{account_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_account(
    account_id: int,
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db)
):
    db_account = await get_db_item_or_404(
        db, current_user.id, crud.get_account, item_id=account_id
    )
    await crud.delete_account(db=db, db_account=db_account)
    return


# --- Endpoints de Categorias (Categories) ---

@router.post("/categories/", response_model=schemas.CategoryRead, status_code=status.HTTP_201_CREATED)
async def create_category(
    category: schemas.CategoryCreate,
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db)
):
    return await crud.create_user_category(db=db, category=category, user_id=current_user.id)

@router.get("/categories/", response_model=List[schemas.CategoryRead])
async def read_categories(
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db)
):
    return await crud.get_categories_by_user(db=db, user_id=current_user.id)

@router.get("/categories/{category_id}", response_model=schemas.CategoryRead)
async def read_category(
    category_id: int,
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db)
):
    return await get_db_item_or_404(
        db, current_user.id, crud.get_category, item_id=category_id
    )

@router.patch("/categories/{category_id}", response_model=schemas.CategoryRead)
async def update_category(
    category_id: int,
    category_in: schemas.CategoryUpdate,
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db)
):
    db_category = await get_db_item_or_404(
        db, current_user.id, crud.get_category, item_id=category_id
    )
    return await crud.update_category(db=db, db_category=db_category, category_in=category_in)

@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_category(
    category_id: int,
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db)
):
    db_category = await get_db_item_or_404(
        db, current_user.id, crud.get_category, item_id=category_id
    )
    await crud.delete_category(db=db, db_category=db_category)
    return

# --- Endpoints de Transações (Transactions) ---

@router.post("/transactions/", response_model=schemas.TransactionRead, status_code=status.HTTP_201_CREATED)
async def create_transaction(
    transaction: schemas.TransactionCreate,
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db)
):
    # Validação cruzada (a conta e a categoria pertencem ao usuário?)
    await get_db_item_or_404(
        db, current_user.id, crud.get_account, item_id=transaction.account_id
    )
    if transaction.category_id:
        await get_db_item_or_404(
            db, current_user.id, crud.get_category, item_id=transaction.category_id
        )
            
    return await crud.create_user_transaction(db=db, transaction=transaction, user_id=current_user.id)

@router.get("/transactions/", response_model=List[schemas.TransactionRead])
async def read_transactions(
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db), 
    skip: int = 0, 
    limit: int = 100
):
    return await crud.get_transactions_by_user(
        db=db, user_id=current_user.id, skip=skip, limit=limit
    )

@router.get("/transactions/{transaction_id}", response_model=schemas.TransactionRead)
async def read_transaction(
    transaction_id: int,
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db)
):
    return await get_db_item_or_404(
        db, current_user.id, crud.get_transaction, item_id=transaction_id
    )

@router.patch("/transactions/{transaction_id}", response_model=schemas.TransactionRead)
async def update_transaction(
    transaction_id: int,
    transaction_in: schemas.TransactionUpdate,
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db)
):
    db_transaction = await get_db_item_or_404(
        db, current_user.id, crud.get_transaction, item_id=transaction_id
    )
    
    if transaction_in.account_id:
        await get_db_item_or_404(
            db, current_user.id, crud.get_account, item_id=transaction_in.account_id
        )
        
    if transaction_in.category_id:
        await get_db_item_or_404(
            db, current_user.id, crud.get_category, item_id=transaction_in.category_id
        )

    return await crud.update_transaction(db=db, db_transaction=db_transaction, transaction_in=transaction_in)

@router.delete("/transactions/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_transaction(
    transaction_id: int,
    current_user: CurrentUser,
    db: AsyncSession = Depends(get_db)
):
    db_transaction = await get_db_item_or_404(
        db, current_user.id, crud.get_transaction, item_id=transaction_id
    )
    await crud.delete_transaction(db=db, db_transaction=db_transaction)
    return