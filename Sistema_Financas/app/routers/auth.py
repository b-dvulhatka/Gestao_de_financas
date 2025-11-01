from fastapi import APIRouter, Depends, HTTPException, status, Response, Request
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Annotated
from datetime import timedelta 

from app import crud, schemas, security
from app.database import get_db

router = APIRouter(
    prefix="/auth",
    tags=["Autenticação"]
)

@router.post("/register", response_model=schemas.UserRead, status_code=status.HTTP_201_CREATED)
async def register_user(
    user: schemas.UserCreate, 
    db: AsyncSession = Depends(get_db)
):
    db_user = await crud.get_user_by_email(db, email=user.email)
    if db_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Email já registrado"
        )
    created_user = await crud.create_user(db, user=user)
    return created_user

@router.post("/token", response_model=schemas.Token)
async def login_for_access_token(
    response: Response, 
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
    db: AsyncSession = Depends(get_db)
):
    # ... (lógica de verificação do usuário inalterada) ...
    user = await crud.get_user_by_email(db, email=form_data.username)
    if not user or not security.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou senha incorretos",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
         raise HTTPException(status_code=400, detail="Usuário inativo")
    
    access_token = security.create_access_token(data={"sub": user.email})
    refresh_token = security.create_refresh_token(data={"sub": user.email})
    
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=False,    # Correto para HTTP, trocar para True em HTTPS
        samesite="lax",
        expires=timedelta(days=security.REFRESH_TOKEN_EXPIRE_DAYS)
    )
    
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(response: Response):
    """
    Limpa o cookie do refresh token.
    """
    response.delete_cookie(
        key="refresh_token", 
        httponly=True, 
        secure=False, # Correto para HTTP, trocar para True em HTTPS
        samesite="lax"
    )
    return

@router.post("/refresh", response_model=schemas.Token)
async def refresh_access_token(
    request: Request, 
    db: AsyncSession = Depends(get_db)
):
    """
    Gera um novo Access Token usando o Refresh Token do cookie.
    """    
    refresh_token = request.cookies.get("refresh_token")
    
    if not refresh_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token não encontrado",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # ... (resto da lógica de validação do token inalterada) ...
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Refresh token inválido ou expirado",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = security.jwt.decode(
            refresh_token, 
            security.SECRET_KEY, 
            algorithms=[security.ALGORITHM]
        )
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except (security.JWTError, security.ValidationError):
        raise credentials_exception
    
    user = await crud.get_user_by_email(db, email=email)
    if user is None or not user.is_active:
        raise credentials_exception
        
    new_access_token = security.create_access_token(data={"sub": user.email})
    return {"access_token": new_access_token, "token_type": "bearer"}