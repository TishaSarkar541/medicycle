"""Pydantic request and response schemas."""

from datetime import date, datetime
from typing import Literal
from pydantic import BaseModel, Field


UserRole = Literal["Admin", "Pharmacist", "Partner Clinic"]


class AuthConfigOut(BaseModel):
    google_client_id_configured: bool
    google_client_id: str


class GoogleAuthRequest(BaseModel):
    credential: str = Field(..., min_length=10, description="Google ID token JWT")


class UserOut(BaseModel):
    id: int
    email: str
    name: str
    avatar_url: str | None = None
    role: str
    branch_id: int | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class UserRoleUpdate(BaseModel):
    role: UserRole
    branch_id: int | None = None


class BranchOut(BaseModel):
    id: int
    name: str
    code: str
    city: str
    region: str
    latitude: float
    longitude: float
    branch_type: str
    lead_time_days: int

    model_config = {"from_attributes": True}


class MedicineOut(BaseModel):
    id: int
    sku: str
    name: str
    generic_name: str
    category: str
    storage_condition: str
    is_otc: bool
    safety_stock_days: int
    unit_label: str

    model_config = {"from_attributes": True}


class MedicineCreate(BaseModel):
    sku: str = Field(..., min_length=2, max_length=64)
    name: str = Field(..., min_length=2, max_length=200)
    generic_name: str = Field(..., min_length=2, max_length=200)
    category: str = Field(..., min_length=2, max_length=100)
    storage_condition: str = "Ambient (15-25°C)"
    is_otc: bool = False
    safety_stock_days: int = Field(default=14, ge=1, le=180)
    unit_label: str = "units"


class BatchCreate(BaseModel):
    medicine_id: int | None = None
    sku: str | None = None
    medicine_name: str | None = None
    generic_name: str | None = None
    category: str | None = None
    storage_condition: str | None = None
    is_otc: bool = False
    branch_id: int
    batch_number: str = Field(..., min_length=2, max_length=80)
    initial_quantity: int = Field(..., ge=1, le=1_000_000)
    unit_cost: float = Field(..., gt=0)
    manufacture_date: date
    expiry_date: date


class BatchUpdate(BaseModel):
    current_quantity: int | None = Field(default=None, ge=0)
    unit_cost: float | None = Field(default=None, gt=0)
    expiry_date: date | None = None
    status: Literal["Active", "Depleted", "Expired", "Disposed"] | None = None


class BatchEnrichedOut(BaseModel):
    id: int
    medicine_id: int
    medicine_name: str
    generic_name: str
    sku: str
    category: str
    storage_condition: str
    is_otc: bool
    branch_id: int
    branch_name: str
    branch_code: str
    batch_number: str
    initial_quantity: int
    current_quantity: int
    unit_cost: float
    total_value: float
    manufacture_date: date
    expiry_date: date
    status: str
    days_to_expiry: int
    predicted_daily_demand: float
    projected_waste_units: int
    projected_waste_value: float
    risk_score: float
    risk_tier: str
    recommended_action: str
    suggested_markdown_pct: int


class DispenseRequest(BaseModel):
    medicine_id: int
    branch_id: int
    quantity: int = Field(..., ge=1, le=100_000)
    note: str | None = None


class DispenseAllocation(BaseModel):
    batch_id: int
    batch_number: str
    expiry_date: date
    quantity_taken: int
    remaining_in_batch: int


class DispenseResponse(BaseModel):
    medicine_id: int
    branch_id: int
    total_dispensed: int
    allocations: list[DispenseAllocation]


class TransferRecommendationOut(BaseModel):
    id: int | None = None
    medicine_id: int
    medicine_name: str
    sku: str
    source_batch_id: int
    batch_number: str
    expiry_date: date
    source_branch_id: int
    source_branch_name: str
    target_branch_id: int
    target_branch_name: str
    quantity: int
    estimated_savings: float
    distance_km: float
    ai_rationale: str
    status: str
    created_at: datetime | None = None
    executed_at: datetime | None = None


class CopilotQueryRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=1000)


class CopilotQueryResponse(BaseModel):
    answer: str
    engine: str
    supporting_records: list[dict]
