from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app import models, schemas
from app.security import get_password_hash
from typing import List, Optional

# --- CRUD de Usuário ---
async def get_user_by_email(db: AsyncSession, email: str) -> Optional[models.User]:
    result = await db.execute(select(models.User).filter(models.User.email == email))
    return result.scalars().first()

async def get_user_by_id(db: AsyncSession, user_id: int) -> Optional[models.User]:
    result = await db.execute(select(models.User).filter(models.User.id == user_id))
    return result.scalars().first()

async def create_user(db: AsyncSession, user: schemas.UserCreate) -> models.User:
    hashed_password = get_password_hash(user.password)
    db_user = models.User(email=user.email, hashed_password=hashed_password)
    db.add(db_user)
    await db.commit()
    await db.refresh(db_user)
    return db_user

# --- CRUD de Contas ---
async def get_account(db: AsyncSession, item_id: int, user_id: int) -> Optional[models.Account]:
    result = await db.execute(
        select(models.Account)
        .filter(models.Account.id == item_id, models.Account.user_id == user_id)
    )
    return result.scalars().first()

async def get_accounts_by_user(db: AsyncSession, user_id: int) -> List[models.Account]:
    result = await db.execute(
        select(models.Account).filter(models.Account.user_id == user_id)
    )
    return result.scalars().all()

async def create_user_account(db: AsyncSession, account: schemas.AccountCreate, user_id: int) -> models.Account:
    db_account = models.Account(**account.model_dump(), user_id=user_id)
    db.add(db_account)
    await db.commit()
    await db.refresh(db_account)
    return db_account

async def update_account(db: AsyncSession, db_account: models.Account, account_in: schemas.AccountUpdate) -> models.Account:
    update_data = account_in.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_account, key, value)
    db.add(db_account)
    await db.commit()
    await db.refresh(db_account)
    return db_account

async def delete_account(db: AsyncSession, db_account: models.Account) -> None:
    await db.delete(db_account)
    await db.commit()
    return

# --- CRUD de Categorias ---
async def get_category(db: AsyncSession, item_id: int, user_id: int) -> Optional[models.Category]:
    result = await db.execute(
        select(models.Category)
        .filter(models.Category.id == item_id, models.Category.user_id == user_id)
    )
    return result.scalars().first()

async def get_categories_by_user(db: AsyncSession, user_id: int) -> List[models.Category]:
    result = await db.execute(
        select(models.Category).filter(models.Category.user_id == user_id)
    )
    return result.scalars().all()

async def create_user_category(db: AsyncSession, category: schemas.CategoryCreate, user_id: int) -> models.Category:
    db_category = models.Category(**category.model_dump(), user_id=user_id)
    db.add(db_category)
    await db.commit()
    await db.refresh(db_category)
    return db_category

async def update_category(db: AsyncSession, db_category: models.Category, category_in: schemas.CategoryUpdate) -> models.Category:
    update_data = category_in.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_category, key, value)
    db.add(db_category)
    await db.commit()
    await db.refresh(db_category)
    return db_category

async def delete_category(db: AsyncSession, db_category: models.Category) -> None:
    await db.delete(db_category)
    await db.commit()
    return

# --- CRUD de Transações ---
async def get_transaction(db: AsyncSession, item_id: int, user_id: int) -> Optional[models.Transaction]:
    result = await db.execute(
        select(models.Transaction)
        .filter(models.Transaction.id == item_id, models.Transaction.user_id == user_id)
    )
    return result.scalars().first()

async def get_transactions_by_user(db: AsyncSession, user_id: int, skip: int = 0, limit: int = 100) -> List[models.Transaction]:
    result = await db.execute(
        select(models.Transaction)
        .filter(models.Transaction.user_id == user_id)
        .order_by(models.Transaction.date.desc())
        .offset(skip)
        .limit(limit)
    )
    return result.scalars().all()

async def create_user_transaction(db: AsyncSession, transaction: schemas.TransactionCreate, user_id: int) -> models.Transaction:
    db_transaction = models.Transaction(**transaction.model_dump(), user_id=user_id)
    db.add(db_transaction)
    await db.commit()
    await db.refresh(db_transaction)
    return db_transaction

async def update_transaction(db: AsyncSession, db_transaction: models.Transaction, transaction_in: schemas.TransactionUpdate) -> models.Transaction:
    update_data = transaction_in.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_transaction, key, value)
    db.add(db_transaction)
    await db.commit()
    await db.refresh(db_transaction)
    return db_transaction

async def delete_transaction(db: AsyncSession, db_transaction: models.Transaction) -> None:
    await db.delete(db_transaction)
    await db.commit()
    return