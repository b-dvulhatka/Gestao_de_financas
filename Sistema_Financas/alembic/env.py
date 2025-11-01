import os
import sys
from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool
from sqlalchemy.ext.asyncio import AsyncEngine

# --- 1. Carregar .env ---
# Importa o dotenv para ler nosso arquivo .env
from dotenv import load_dotenv

# Aponta para o .env na pasta raiz (um nível acima de 'alembic/')
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

# --- 2. Adicionar 'app' ao Caminho (Sys Path) ---
# Isso permite ao Alembic encontrar nossos modelos em 'app/models.py'
sys.path.insert(0, os.path.realpath(os.path.join(os.path.dirname(__file__), '..')))

# --- 3. Importar nossos Modelos (Base) ---
from app.models import Base 

# (Código padrão do Alembic)
config = context.config

# --- 4. Setar a URL do Banco no config ---
# Pega a DATABASE_URL do .env (que carregamos acima)
# e a define no config do Alembic (que o alembic.ini agora espera)
db_url = os.getenv('DATABASE_URL')
if not db_url:
    raise ValueError("DATABASE_URL não encontrada no .env")

# Ajuste para o Alembic síncrono (Alembic usa 'psycopg2' síncrono)
# Nossos modelos são async, mas o Alembic não é.
# Trocamos o driver 'asyncpg' por 'psycopg2' (que já instalamos)
db_url = db_url.replace("postgresql+asyncpg", "postgresql+psycopg2")

config.set_main_option('sqlalchemy.url', db_url)

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# --- 5. Apontar para nossos Modelos ---
target_metadata = Base.metadata

# (Função de migração offline - opcional)
def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()

# (Função síncrona helper para a migração online)
def do_run_migrations(connection):
    context.configure(connection=connection, target_metadata=target_metadata)
    with context.begin_transaction():
        context.run_migrations()

# --- 6. Configuração Assíncrona (Online) ---
# Tivemos que fazer uma adaptação para o Alembic rodar 
# em um event loop, mas usando a engine síncrona
async def run_migrations_online() -> None:
    """Run migrations in 'online' mode.
    This requires a 'connection' and is wrapped in an async function
    to work with our async setup.
    """
    
    # Usamos o 'config' modificado (com a URL síncrona)
    connectable = engine_from_config(
        config.get_section(config.config_ini_section),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
        # future=True # Removido para compatibilidade síncrona do Alembic
    )

    # (Alembic usa conexão síncrona para migrações)
    with connectable.connect() as connection:
        do_run_migrations(connection)

# Lógica principal de execução
if context.is_offline_mode():
    run_migrations_offline()
else:
    # (Alembic usa asyncio)
    import asyncio
    asyncio.run(run_migrations_online())