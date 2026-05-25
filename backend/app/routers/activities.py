from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException

from app.database import get_pool
from app.schemas import ActivityCreate, ActivityResponse

router = APIRouter(tags=["activities"])


@router.get("/deals/{deal_id}/activities", response_model=list[ActivityResponse])
async def list_activities(deal_id: int):
    pool = await get_pool()

    async with pool.acquire() as conn:
        deal = await conn.fetchrow("SELECT id FROM deals WHERE id = $1", deal_id)
        if not deal:
            raise HTTPException(status_code=404, detail="Deal not found")

        rows = await conn.fetch(
            "SELECT * FROM activities WHERE deal_id = $1 ORDER BY date DESC",
            deal_id,
        )

    return [ActivityResponse(**dict(row)) for row in rows]


@router.post("/deals/{deal_id}/activities", response_model=ActivityResponse, status_code=201)
async def create_activity(deal_id: int, activity: ActivityCreate):
    pool = await get_pool()

    async with pool.acquire() as conn:
        deal = await conn.fetchrow("SELECT id FROM deals WHERE id = $1", deal_id)
        if not deal:
            raise HTTPException(status_code=404, detail="Deal not found")

        activity_date = activity.date or datetime.now(timezone.utc)
        row = await conn.fetchrow(
            """INSERT INTO activities (deal_id, type, subject, content, date)
               VALUES ($1, $2, $3, $4, $5) RETURNING *""",
            deal_id, activity.type, activity.subject, activity.content, activity_date,
        )

    return ActivityResponse(**dict(row))


@router.delete("/activities/{activity_id}", status_code=204)
async def delete_activity(activity_id: int):
    pool = await get_pool()

    async with pool.acquire() as conn:
        result = await conn.execute("DELETE FROM activities WHERE id = $1", activity_id)

    if result == "DELETE 0":
        raise HTTPException(status_code=404, detail="Activity not found")
