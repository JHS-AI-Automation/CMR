import math
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Query

from app.database import get_pool
from app.schemas import DealCreate, DealUpdate, DealResponse, DealListResponse

router = APIRouter(tags=["deals"])

VALID_STATUSES = {"lead", "eerste_contact", "gesprek_gehad", "voorstel_verstuurd", "gewonnen", "verloren"}
SORTABLE_COLUMNS = {"company", "contact_name", "region", "status", "priority", "follow_up_date", "created_at", "expected_revenue"}


@router.get("/deals", response_model=DealListResponse)
async def list_deals(
    search: str | None = None,
    status: str | None = None,
    region: str | None = None,
    priority: int | None = None,
    follow_up_before: str | None = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=25, ge=1, le=100),
):
    pool = await get_pool()

    if sort_by not in SORTABLE_COLUMNS:
        sort_by = "created_at"
    if sort_order not in ("asc", "desc"):
        sort_order = "desc"

    conditions = []
    params = []
    idx = 1

    if search:
        conditions.append(
            f"(company ILIKE ${idx} OR contact_name ILIKE ${idx} OR notes ILIKE ${idx})"
        )
        params.append(f"%{search}%")
        idx += 1

    if status:
        conditions.append(f"status = ${idx}")
        params.append(status)
        idx += 1

    if region:
        conditions.append(f"region = ${idx}")
        params.append(region)
        idx += 1

    if priority is not None:
        conditions.append(f"priority = ${idx}")
        params.append(priority)
        idx += 1

    if follow_up_before:
        conditions.append(f"follow_up_date <= ${idx}")
        params.append(follow_up_before)
        idx += 1

    where_clause = "WHERE " + " AND ".join(conditions) if conditions else ""

    async with pool.acquire() as conn:
        count_row = await conn.fetchrow(
            f"SELECT COUNT(*) as total FROM deals {where_clause}", *params
        )
        total = count_row["total"]

        offset = (page - 1) * per_page
        rows = await conn.fetch(
            f"""SELECT * FROM deals {where_clause}
                ORDER BY {sort_by} {sort_order} NULLS LAST
                LIMIT ${idx} OFFSET ${idx + 1}""",
            *params, per_page, offset,
        )

    deals = [DealResponse(**dict(row)) for row in rows]
    pages = math.ceil(total / per_page) if total > 0 else 1

    return DealListResponse(deals=deals, total=total, page=page, per_page=per_page, pages=pages)


@router.post("/deals", response_model=DealResponse, status_code=201)
async def create_deal(deal: DealCreate):
    pool = await get_pool()

    if deal.status not in VALID_STATUSES:
        raise HTTPException(status_code=400, detail=f"Invalid status: {deal.status}")

    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            """INSERT INTO deals (
                company, location, region, sector, sector_detail, company_size, website,
                contact_name, contact_function, contact_email, contact_phone, other_contacts,
                ai_opportunity, vacancy_signal, pitch_line,
                status, priority, expected_revenue, probability, source,
                follow_up_date, notes
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7,
                $8, $9, $10, $11, $12,
                $13, $14, $15,
                $16, $17, $18, $19, $20,
                $21, $22
            ) RETURNING *""",
            deal.company, deal.location, deal.region, deal.sector, deal.sector_detail,
            deal.company_size, deal.website,
            deal.contact_name, deal.contact_function, deal.contact_email, deal.contact_phone,
            deal.other_contacts,
            deal.ai_opportunity, deal.vacancy_signal, deal.pitch_line,
            deal.status, deal.priority, deal.expected_revenue, deal.probability, deal.source,
            deal.follow_up_date, deal.notes,
        )

    return DealResponse(**dict(row))


@router.get("/deals/{deal_id}", response_model=DealResponse)
async def get_deal(deal_id: int):
    pool = await get_pool()

    async with pool.acquire() as conn:
        row = await conn.fetchrow("SELECT * FROM deals WHERE id = $1", deal_id)

    if not row:
        raise HTTPException(status_code=404, detail="Deal not found")

    return DealResponse(**dict(row))


@router.put("/deals/{deal_id}", response_model=DealResponse)
async def update_deal(deal_id: int, deal: DealUpdate):
    pool = await get_pool()

    updates = {k: v for k, v in deal.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    if "status" in updates and updates["status"] not in VALID_STATUSES:
        raise HTTPException(status_code=400, detail=f"Invalid status: {updates['status']}")

    updates["updated_at"] = datetime.now(timezone.utc)

    set_parts = []
    params = []
    for idx, (key, value) in enumerate(updates.items(), start=1):
        set_parts.append(f"{key} = ${idx}")
        params.append(value)

    params.append(deal_id)
    set_clause = ", ".join(set_parts)

    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            f"UPDATE deals SET {set_clause} WHERE id = ${len(params)} RETURNING *",
            *params,
        )

    if not row:
        raise HTTPException(status_code=404, detail="Deal not found")

    return DealResponse(**dict(row))


@router.delete("/deals/{deal_id}", status_code=204)
async def delete_deal(deal_id: int):
    pool = await get_pool()

    async with pool.acquire() as conn:
        result = await conn.execute("DELETE FROM deals WHERE id = $1", deal_id)

    if result == "DELETE 0":
        raise HTTPException(status_code=404, detail="Deal not found")
