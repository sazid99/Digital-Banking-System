from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.core.config import CORS_ORIGINS
from src.core.database import Base, SessionLocal, engine
from src.core.seed import seed_admin
from src.features.accounts.routes import beneficiaries_router, router as accounts_router
from src.features.admin.auth_routes import router as staff_auth_router
from src.features.admin.routes import router as admin_router
from src.features.auth.routes import router as auth_router
from src.features.transactions.routes import router as transactions_router
import src.models  # Register shared models with the declarative metadata.


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None, None]:
    # Startup is the first point that opens a database connection.
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_admin(db)
    yield


app = FastAPI(title="Webebank Banking API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_prefix = "/api"
app.include_router(auth_router, prefix=api_prefix)
app.include_router(staff_auth_router, prefix=api_prefix)
app.include_router(accounts_router, prefix=api_prefix)
app.include_router(beneficiaries_router, prefix=api_prefix)
app.include_router(transactions_router, prefix=api_prefix)
app.include_router(admin_router, prefix=api_prefix)


@app.api_route("/", methods=["GET", "HEAD"], tags=["health"])
def root() -> dict[str, str]:
    return {"status": "ok", "service": "Webebank API", "health": "/health"}


@app.get("/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}
