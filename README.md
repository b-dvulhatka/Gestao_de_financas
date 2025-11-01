# 📈 Gestão de Finanças com IA

Um sistema full-stack de gestão de finanças pessoais, construído com FastAPI (Python) para o backend e React (JavaScript) para o frontend. O projeto permite o gerenciamento completo de contas, categorias e transações, com um dashboard interativo e um assistente de IA autônomo capaz de analisar e modificar os dados do usuário.

## ✨ Funcionalidades Principais

* **Autenticação Segura (Nível Produção):** Sistema completo de múltiplos usuários com registro e login, usando tokens **JWT** e hashing de senha com **Argon2**. Implementa **Refresh Tokens** em cookies `HttpOnly` para sessões persistentes e seguras, que atualizam automaticamente o token de acesso (de curta duração) sem deslogar o usuário.

* **Gestão Financeira (CRUD Completo):** Interface de usuário (UI) e API para criar, ler, editar e deletar:
    * **Contas:** (ex: "Conta Corrente", "Cartão")
    * **Categorias:** (ex: "Alimentação", "Transporte")
    * **Transações:** (incluindo um **Modal de Edição** pop-up para atualizações rápidas)

* **Dashboard Interativo com Filtros:** Painel principal com métricas de saldo e um gráfico de pizza (`Recharts`) que exibe a divisão de gastos por categoria. O dashboard é dinâmico, com **filtros de data** ("Este Mês", "Mês Passado", "Período Total") que atualizam os gráficos e métricas.

* **Assistente de IA Autônomo com Memória:** Uma interface de chat que se conecta a um agente (**LangChain + OpenAI**) no backend. O agente:
    * **Possui Ferramentas:** Pode *ler* dados do usuário (ex: "Quais categorias eu tenho?") e *escrever* dados (ex: "Categorize a transação 11 como categoria 4"), tudo de forma segura.
    * **Possui Memória de Chat:** O assistente se lembra do contexto da conversa, permitindo perguntas de acompanhamento (ex: "Quais foram as transações sem categoria?" seguido de "OK, categorize a primeira delas como 'Alimentação'").

## 🚀 Tech Stack (Tecnologias Utilizadas)

| Backend (`Sistema_Financas`) | Frontend (`Financas_frontend`) |
| :--- | :--- |
| **Python 3.10+** | **React.js (Vite)** |
| **FastAPI** (Servidor ASGI) | **TailwindCSS** (Estilização) |
| **PostgreSQL** (Banco de Dados) | **Zustand** (Gerenciamento de Estado) |
| **Docker Compose** (Container do BD) | **Axios** (Requisições à API) |
| **SQLAlchemy** (ORM Async) | **React Router** (Roteamento) |
| **Alembic** (Migrações de BD) | **Recharts** (Gráficos) |
| **LangChain (Modular v1.x)** (Core, Community, OpenAI) | JavaScript (ES6+) |
| **Pydantic** (Validação de Dados) | Node.js (npm) |
| **Argon2** (Hashing de Senha) | |

## 📁 Estrutura do Projeto

O projeto é um monorepo com duas pastas principais:



/Gestao\_de\_financas
├── /Sistema\_Financas/    \# Backend (FastAPI, Python)
│   ├── /alembic/
│   ├── /app/
│   │   ├── /ai/
│   │   ├── /routers/
│   │   ├── database.py
│   │   ├── main.py
│   │   ├── models.py
│   │   └── ...
│   ├── .env
│   ├── alembic.ini
│   ├── docker-compose.yml
│   └── requirements.txt
│
└── /Financas\_frontend/   \# Frontend (React.js, Vite)
├── /src/
│   ├── /components/
│   ├── /lib/
│   ├── /pages/
│   ├── /store/
│   ├── App.jsx
│   └── main.jsx
├── package.json
└── tailwind.config.js


## 🛠️ Instalação e Configuração

Siga os passos abaixo para configurar o ambiente de desenvolvimento.

### Pré-requisitos

* [Python 3.10+](https://www.python.org/)
* [Node.js (LTS)](https://nodejs.org/en/)
* [Docker Desktop](https://www.docker.com/products/docker-desktop/) (precisa estar em execução)

---

### 1. Configuração do Backend (`Sistema_Financas`)

1.  **Navegue até a pasta do backend:**
    ```bash
    cd Gestao_de_financas/Sistema_Financas
    ```

2.  **Crie o Ambiente Virtual (venv):**
    ```bash
    python -m venv .venv
    ```

3.  **Ative o venv:**
    * (Windows - PowerShell): `.\.venv\Scripts\Activate.ps1`
    * (Windows - CMD): `.\.venv\Scripts\activate`
    * (Linux/macOS): `source .venv/bin/activate`

4.  **Crie o arquivo `.env`:**
    Crie um arquivo chamado `.env` na raiz da pasta `Sistema_Financas` e cole o conteúdo abaixo.
    *(**Nota:** Usamos a porta `5433` para o banco de dados para evitar conflitos).*

    ```ini
    # URL do Banco (Docker)
    DATABASE_URL="postgresql+asyncpg://postgres:supersecret@localhost:5433/finance_db"
    
    # Chaves de Segurança (Mude a SECRET_KEY)
    SECRET_KEY="SUA_CHAVE_SECRETA_LONGA_E_ALEATORIA_AQUI"
    ALGORITHM="HS256"

    # Configuração dos Tokens (Ex: 15 min e 7 dias)
    ACCESS_TOKEN_EXPIRE_MINUTES=15
    REFRESH_TOKEN_EXPIRE_DAYS=7
    
    # Chave da IA
    OPENAI_API_KEY="sk-..."
    ```

5.  **Instale as dependências Python:**
    (Certifique-se que seu `requirements.txt` está atualizado com `langchain-core`, `langchain-community` e `langchain-openai`)
    ```bash
    pip install -r requirements.txt
    ```

6.  **Inicie o Banco de Dados (Docker):**
    (Certifique-se de que o Docker Desktop esteja em execução)
    ```bash
    docker-compose up -d
    ```

7.  **Execute as Migrações do Banco:**
    (Este comando cria as tabelas no banco de dados pela primeira vez)
    ```bash
    alembic upgrade head
    ```

---

### 2. Configuração do Frontend (`Financas_frontend`)

1.  **Abra um *novo* terminal.**
2.  **Navegue até a pasta do frontend:**
    ```bash
    cd Gestao_de_financas/Financas_frontend
    ```

3.  **Instale as dependências Node.js:**
    ```bash
    npm install
    ```

4.  **Verifique o `package.json` (Importante para Cookies):**
    Para que o sistema de Refresh Token funcione localmente (evitando conflitos de `localhost` vs `127.0.0.1`), certifique-se de que o script `dev` no `package.json` força o host:
    ```json
    "scripts": {
      "dev": "vite --host 127.0.0.1",
      "build": "vite build",
      "lint": "vite lint",
      "preview": "vite preview"
    },
    ```

## 🚀 Executando a Aplicação

Você precisará de **dois terminais** abertos para rodar o projeto.

* **Terminal 1 (Backend):**
    * Navegue até `Sistema_Financas`
    * Ative o `.venv`
    * Execute o servidor FastAPI:
    ```bash
    uvicorn app.main:app --reload
    ```
    *(Backend rodando em `http://127.0.0.1:8000`)*

* **Terminal 2 (Frontend):**
    * Navegue até `Financas_frontend`
    * Execute o servidor Vite:
    ```bash
    npm run dev
    ```
    *(Frontend rodando em `http://127.0.0.1:5173`)*

**Acesso:**
* **Aplicação:** [http://127.0.0.1:5173](http://127.0.0.1:5173)
* **Documentação da API:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
````