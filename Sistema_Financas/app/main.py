from fastapi import FastAPI
from app.routers import auth, finances
from app.routers import ai 
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="Sistema de Finanças com IA",
    description="API para gestão de finanças pessoais com agentes autônomos.",
    version="0.1.0"
)

origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth.router)
app.include_router(finances.router)
app.include_router(ai.router)  

@app.get("/", tags=["Root"])
async def read_root():
    return {"message": "Bem-vindo à API de Finanças"}