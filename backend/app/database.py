import asyncpg
import os
from pathlib import Path

pool: asyncpg.Pool | None = None


async def get_pool() -> asyncpg.Pool:
    if pool is None:
        raise RuntimeError("Database pool not initialized")
    return pool


async def init_db():
    global pool
    database_url = os.environ.get(
        "DATABASE_URL", "postgresql://crm_user:jhs_crm_2026@localhost:5432/jhs_crm"
    )
    pool = await asyncpg.create_pool(database_url, min_size=2, max_size=10)

    migration_file = Path(__file__).parent.parent / "migrations" / "001_initial.sql"
    sql = migration_file.read_text(encoding="utf-8")
    async with pool.acquire() as conn:
        await conn.execute(sql)


async def close_db():
    global pool
    if pool:
        await pool.close()
        pool = None
