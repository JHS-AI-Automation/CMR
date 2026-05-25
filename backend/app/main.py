from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db, close_db
from app.routers import deals, activities, dashboard, import_


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield
    await close_db()


app = FastAPI(title="JHS Acquisitie CRM", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(deals.router, prefix="/api")
app.include_router(activities.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(import_.router, prefix="/api")


@app.get("/api/health")
async def health():
    return {"status": "ok"}
