import io
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, UploadFile, File, Form
import json
import openpyxl

from app.database import get_pool
from app.schemas import ImportPreviewResponse, ImportResultResponse

router = APIRouter(tags=["import"])

VALID_CRM_FIELDS = {
    "company", "location", "region", "sector", "sector_detail", "company_size", "website",
    "contact_name", "contact_function", "contact_email", "contact_phone", "other_contacts",
    "ai_opportunity", "vacancy_signal", "pitch_line",
    "status", "priority", "expected_revenue", "probability", "source",
    "follow_up_date", "notes",
}


def read_excel(file_bytes: bytes) -> tuple[list[str], list[dict[str, str | None]]]:
    wb = openpyxl.load_workbook(io.BytesIO(file_bytes), read_only=True)
    ws = wb.active

    rows_iter = ws.iter_rows()
    header_row = next(rows_iter)
    columns = [str(cell.value).strip() if cell.value else f"Kolom_{i+1}" for i, cell in enumerate(header_row)]

    data = []
    for row in rows_iter:
        values = {columns[i]: (str(cell.value).strip() if cell.value else None) for i, cell in enumerate(row) if i < len(columns)}
        if any(v for v in values.values()):
            data.append(values)

    wb.close()
    return columns, data


def read_csv(file_bytes: bytes) -> tuple[list[str], list[dict[str, str | None]]]:
    import csv
    text = file_bytes.decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(text))
    columns = reader.fieldnames or []
    data = [row for row in reader]
    return columns, data


@router.post("/import/preview", response_model=ImportPreviewResponse)
async def preview_import(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    file_bytes = await file.read()
    ext = file.filename.rsplit(".", 1)[-1].lower()

    if ext == "xlsx":
        columns, data = read_excel(file_bytes)
    elif ext == "csv":
        columns, data = read_csv(file_bytes)
    else:
        raise HTTPException(status_code=400, detail="Only .xlsx and .csv files are supported")

    preview = data[:5]

    return ImportPreviewResponse(columns=columns, preview_rows=preview, total_rows=len(data))


@router.post("/import/execute", response_model=ImportResultResponse)
async def execute_import(
    file: UploadFile = File(...),
    column_mapping: str = Form(...),
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    try:
        mapping = json.loads(column_mapping)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid column_mapping JSON")

    for crm_field in mapping.values():
        if crm_field not in VALID_CRM_FIELDS:
            raise HTTPException(status_code=400, detail=f"Invalid CRM field: {crm_field}")

    file_bytes = await file.read()
    ext = file.filename.rsplit(".", 1)[-1].lower()

    if ext == "xlsx":
        _, data = read_excel(file_bytes)
    elif ext == "csv":
        _, data = read_csv(file_bytes)
    else:
        raise HTTPException(status_code=400, detail="Only .xlsx and .csv files are supported")

    pool = await get_pool()
    imported = 0
    skipped = 0
    errors = []

    for i, row in enumerate(data):
        mapped = {}
        for excel_col, crm_field in mapping.items():
            value = row.get(excel_col)
            if value:
                mapped[crm_field] = value

        if "company" not in mapped or not mapped["company"]:
            skipped += 1
            continue

        if "status" not in mapped:
            mapped["status"] = "lead"
        if "priority" not in mapped:
            mapped["priority"] = "3"

        try:
            priority = int(mapped.get("priority", "3"))
            priority = max(1, min(5, priority))
        except ValueError:
            priority = 3

        try:
            async with pool.acquire() as conn:
                await conn.execute(
                    """INSERT INTO deals (
                        company, location, region, sector, sector_detail, company_size, website,
                        contact_name, contact_function, contact_email, contact_phone, other_contacts,
                        ai_opportunity, vacancy_signal, pitch_line,
                        status, priority, source, notes
                    ) VALUES (
                        $1, $2, $3, $4, $5, $6, $7,
                        $8, $9, $10, $11, $12,
                        $13, $14, $15,
                        $16, $17, $18, $19
                    )""",
                    mapped.get("company"),
                    mapped.get("location"),
                    mapped.get("region"),
                    mapped.get("sector"),
                    mapped.get("sector_detail"),
                    mapped.get("company_size"),
                    mapped.get("website"),
                    mapped.get("contact_name"),
                    mapped.get("contact_function"),
                    mapped.get("contact_email"),
                    mapped.get("contact_phone"),
                    mapped.get("other_contacts"),
                    mapped.get("ai_opportunity"),
                    mapped.get("vacancy_signal"),
                    mapped.get("pitch_line"),
                    mapped.get("status", "lead"),
                    priority,
                    mapped.get("source"),
                    mapped.get("notes"),
                )
            imported += 1
        except Exception as e:
            errors.append(f"Row {i + 1}: {str(e)}")
            skipped += 1

    return ImportResultResponse(imported=imported, skipped=skipped, errors=errors)
