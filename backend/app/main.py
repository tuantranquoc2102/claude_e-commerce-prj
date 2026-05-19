import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app.api import (
    account,
    admin,
    auth,
    blog,
    cart,
    categories,
    downloads,
    faq,
    orders,
    pages,
    products,
    settings as settings_api,
    tags,
)
from app.core.config import settings
from app.db.session import Base, engine

STATIC_DIR = "/app/static"
IMAGES_DIR = os.path.join(STATIC_DIR, "images")


@asynccontextmanager
async def lifespan(app: FastAPI):
    os.makedirs(IMAGES_DIR, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    with engine.begin() as conn:
        conn.execute(
            text(
                "ALTER TABLE pages ADD COLUMN IF NOT EXISTS sections JSONB "
                "NOT NULL DEFAULT '[]'::jsonb"
            )
        )
        conn.execute(
            text(
                "ALTER TABLE pages ADD COLUMN IF NOT EXISTS subtitle VARCHAR(500) "
                "NOT NULL DEFAULT ''"
            )
        )
        conn.execute(
            text(
                "ALTER TABLE pages ADD COLUMN IF NOT EXISTS show_header BOOLEAN "
                "NOT NULL DEFAULT TRUE"
            )
        )
    yield


app = FastAPI(title=settings.PROJECT_NAME, lifespan=lifespan)
os.makedirs(IMAGES_DIR, exist_ok=True)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"name": settings.PROJECT_NAME, "status": "ok"}


@app.get("/api/v1/health")
def health():
    return {"status": "healthy"}


prefix = settings.API_V1_PREFIX
app.include_router(auth.router, prefix=prefix)
app.include_router(account.router, prefix=prefix)
app.include_router(products.router, prefix=prefix)
app.include_router(categories.router, prefix=prefix)
app.include_router(tags.router, prefix=prefix)
app.include_router(settings_api.router, prefix=prefix)
app.include_router(pages.router, prefix=prefix)
app.include_router(faq.router, prefix=prefix)
app.include_router(blog.router, prefix=prefix)
app.include_router(cart.router, prefix=prefix)
app.include_router(orders.router, prefix=prefix)
app.include_router(downloads.router, prefix=prefix)
app.include_router(admin.router, prefix=prefix)
