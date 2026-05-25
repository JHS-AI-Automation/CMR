from datetime import date, datetime
from decimal import Decimal
from pydantic import BaseModel, Field


class DealCreate(BaseModel):
    company: str
    location: str | None = None
    region: str | None = None
    sector: str | None = None
    sector_detail: str | None = None
    company_size: str | None = None
    website: str | None = None
    contact_name: str | None = None
    contact_function: str | None = None
    contact_email: str | None = None
    contact_phone: str | None = None
    other_contacts: str | None = None
    ai_opportunity: str | None = None
    vacancy_signal: str | None = None
    pitch_line: str | None = None
    status: str = "lead"
    priority: int = Field(default=3, ge=1, le=5)
    expected_revenue: Decimal | None = None
    probability: int | None = Field(default=None, ge=0, le=100)
    source: str | None = None
    follow_up_date: date | None = None
    notes: str | None = None


class DealUpdate(BaseModel):
    company: str | None = None
    location: str | None = None
    region: str | None = None
    sector: str | None = None
    sector_detail: str | None = None
    company_size: str | None = None
    website: str | None = None
    contact_name: str | None = None
    contact_function: str | None = None
    contact_email: str | None = None
    contact_phone: str | None = None
    other_contacts: str | None = None
    ai_opportunity: str | None = None
    vacancy_signal: str | None = None
    pitch_line: str | None = None
    status: str | None = None
    priority: int | None = Field(default=None, ge=1, le=5)
    expected_revenue: Decimal | None = None
    probability: int | None = Field(default=None, ge=0, le=100)
    source: str | None = None
    follow_up_date: date | None = None
    notes: str | None = None


class DealResponse(BaseModel):
    id: int
    company: str
    location: str | None
    region: str | None
    sector: str | None
    sector_detail: str | None
    company_size: str | None
    website: str | None
    contact_name: str | None
    contact_function: str | None
    contact_email: str | None
    contact_phone: str | None
    other_contacts: str | None
    ai_opportunity: str | None
    vacancy_signal: str | None
    pitch_line: str | None
    status: str
    priority: int
    expected_revenue: Decimal | None
    probability: int | None
    source: str | None
    follow_up_date: date | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


class DealListResponse(BaseModel):
    deals: list[DealResponse]
    total: int
    page: int
    per_page: int
    pages: int


class ActivityCreate(BaseModel):
    type: str
    subject: str | None = None
    content: str | None = None
    date: datetime | None = None


class ActivityResponse(BaseModel):
    id: int
    deal_id: int
    type: str
    subject: str | None
    content: str | None
    date: datetime
    created_at: datetime


class DashboardResponse(BaseModel):
    pipeline_counts: dict[str, int]
    pipeline_value: Decimal
    won_this_month: int
    lost_this_month: int
    deals_by_region: dict[str, int]


class FollowUpResponse(BaseModel):
    id: int
    company: str
    contact_name: str | None
    follow_up_date: date
    status: str
    is_overdue: bool


class ImportPreviewResponse(BaseModel):
    columns: list[str]
    preview_rows: list[dict[str, str | None]]
    total_rows: int


class ImportExecuteRequest(BaseModel):
    column_mapping: dict[str, str]


class ImportResultResponse(BaseModel):
    imported: int
    skipped: int
    errors: list[str]
