import os
from dotenv import load_dotenv
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase
from typing import AsyncGenerator

# Carrega as variáveis do .env
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError("DATABASE_URL não definida no arquivo .env")

# Cria a engine assíncrona
engine = create_async_engine(DATABASE_URL)

# Cria uma fábrica de sessões assíncronas
AsyncSessionLocal = async_sessionmaker(
    bind=engine, 
    expire_on_commit=False,
    class_=AsyncSession
)

# Base para modelos declarativos
class Base(DeclarativeBase):
    pass

# Função de dependência para obter uma sessão do banco de dados
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Dependência para injetar a sessão do banco em rotas"""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()