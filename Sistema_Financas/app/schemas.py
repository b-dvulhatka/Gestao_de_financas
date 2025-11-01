from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional, List
from datetime import datetime
from decimal import Decimal

# === Schemas de Token ===
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# === Schemas de Usuário ===
class UserBase(BaseModel):
    email: EmailStr

class UserCreate(UserBase):
    password: str

class UserRead(UserBase):
    id: int
    email: EmailStr
    is_active: bool
    model_config = ConfigDict(from_attributes=True)

# === Schemas de Categoria ===
class CategoryBase(BaseModel):
    name: str

class CategoryCreate(CategoryBase):
    pass

class CategoryUpdate(BaseModel):
    name: Optional[str] = None # Todos os campos são opcionais

class CategoryRead(CategoryBase):
    id: int
    name: str
    user_id: int
    model_config = ConfigDict(from_attributes=True)

# === Schemas de Conta ===
class AccountBase(BaseModel):
    name: str
    type: str = "Conta Corrente"
    initial_balance: Decimal = Decimal("0.0")

class AccountCreate(AccountBase):
    pass

class AccountUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    initial_balance: Optional[Decimal] = None

class AccountRead(AccountBase):
    id: int
    user_id: int
    model_config = ConfigDict(from_attributes=True)

# === Schemas de Transação ===
class TransactionBase(BaseModel):
    description: str
    amount: Decimal
    date: datetime = datetime.now()

class TransactionCreate(TransactionBase):
    account_id: int
    category_id: Optional[int] = None

class TransactionUpdate(BaseModel):
    description: Optional[str] = None
    amount: Optional[Decimal] = None
    date: Optional[datetime] = None
    account_id: Optional[int] = None
    category_id: Optional[int] = None # <-- Este é o campo crucial para o Agente de IA

class TransactionRead(TransactionBase):
    id: int
    description: str
    amount: Decimal
    date: datetime
    user_id: int
    account_id: int
    category_id: Optional[int] = None
    model_config = ConfigDict(from_attributes=True)