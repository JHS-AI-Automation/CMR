from datetime import date
from decimal import Decimal

from fastapi import APIRouter

from app.database import get_pool
from app.schemas import DashboardResponse, FollowUpResponse

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard", response_model=DashboardResponse)
async def get_dashboard():
    pool = await get_pool()

    async with pool.acquire() as conn:
        status_rows = await conn.fetch(
            "SELECT status, COUNT(*) as count FROM deals GROUP BY status"
        )
        pipeline_counts = {row["status"]: row["count"] for row in status_rows}

        value_row = await conn.fetchrow(
            """SELECT COALESCE(SUM(
                CASE WHEN expected_revenue IS NOT NULL AND probability IS NOT NULL
                THEN expected_revenue * probability / 100
                ELSE 0 END
            ), 0) as total
            FROM deals WHERE status NOT IN ('gewonnen', 'verloren')"""
        )
        pipeline_value = value_row["total"]

        today = date.today()
        first_of_month = today.replace(day=1)

        won_row = await conn.fetchrow(
            """SELECT COUNT(*) as count FROM deals
               WHERE status = 'gewonnen' AND updated_at >= $1""",
            first_of_month,
        )

        lost_row = await conn.fetchrow(
            """SELECT COUNT(*) as count FROM deals
               WHERE status = 'verloren' AND updated_at >= $1""",
            first_of_month,
        )

        region_rows = await conn.fetch(
            """SELECT COALESCE(region, 'Onbekend') as region, COUNT(*) as count
               FROM deals WHERE status NOT IN ('gewonnen', 'verloren')
               GROUP BY region ORDER BY count DESC"""
        )
        deals_by_region = {row["region"]: row["count"] for row in region_rows}

    return DashboardResponse(
        pipeline_counts=pipeline_counts,
        pipeline_value=Decimal(str(pipeline_value)),
        won_this_month=won_row["count"],
        lost_this_month=lost_row["count"],
        deals_by_region=deals_by_region,
    )


@router.get("/dashboard/follow-ups", response_model=list[FollowUpResponse])
async def get_follow_ups():
    pool = await get_pool()
    today = date.today()

    async with pool.acquire() as conn:
        rows = await conn.fetch(
            """SELECT id, company, contact_name, follow_up_date, status
               FROM deals
               WHERE follow_up_date IS NOT NULL
                 AND status NOT IN ('gewonnen', 'verloren')
                 AND follow_up_date <= $1
               ORDER BY follow_up_date ASC""",
            today,
        )

    return [
        FollowUpResponse(
            id=row["id"],
            company=row["company"],
            contact_name=row["contact_name"],
            follow_up_date=row["follow_up_date"],
            status=row["status"],
            is_overdue=row["follow_up_date"] < today,
        )
        for row in rows
    ]
