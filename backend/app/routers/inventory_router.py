"""Inventory, FEFO Dispensing, Batch CRUD, and CSV Import/Export routes."""

import csv
import io
from datetime import date, datetime, timezone
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.auth import get_current_user, require_roles
from app.database import get_db
from app.models import AuditLog, Branch, DispensingLog, Medicine, MedicineBatch, User
from app.schemas import (
    BatchCreate,
    BatchEnrichedOut,
    BatchUpdate,
    BranchOut,
    DispenseAllocation,
    DispenseRequest,
    DispenseResponse,
    MedicineCreate,
    MedicineOut,
)
from app.services.ml_engine import enrich_batches

router = APIRouter(prefix="/api", tags=["Inventory & FEFO"])


@router.get("/branches", response_model=list[BranchOut])
def list_branches(db: Session = Depends(get_db)):
    """List all branches in the MediCycle clinic network."""
    return db.query(Branch).order_by(Branch.id.asc()).all()


@router.get("/medicines", response_model=list[MedicineOut])
def list_medicines(
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    """List all registered medicines."""
    return db.query(Medicine).order_by(Medicine.name.asc()).all()


@router.post("/medicines", response_model=MedicineOut, status_code=status.HTTP_201_CREATED)
def create_medicine(
    body: MedicineCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Admin", "Pharmacist")),
):
    """Register a new medicine SKU."""
    existing = db.query(Medicine).filter(Medicine.sku == body.sku.strip()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Medicine with SKU '{body.sku}' already exists.",
        )
    med = Medicine(**body.model_dump())
    db.add(med)
    db.flush()
    db.add(
        AuditLog(
            actor_email=user.email,
            action="MEDICINE_CREATED",
            entity_type="Medicine",
            entity_id=str(med.id),
            details=f"Registered medicine {med.name} ({med.sku})",
        )
    )
    db.commit()
    db.refresh(med)
    return med


@router.get("/batches", response_model=list[BatchEnrichedOut])
def list_batches(
    branch_id: int | None = Query(default=None),
    category: str | None = Query(default=None),
    risk_tier: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    """List all batches enriched with live ML demand forecasts and expiry risk scores."""
    items = enrich_batches(db)
    if branch_id is not None:
        items = [b for b in items if b["branch_id"] == branch_id]
    if category:
        items = [b for b in items if b["category"].lower() == category.lower()]
    if risk_tier:
        items = [b for b in items if b["risk_tier"].lower() == risk_tier.lower()]
    if search:
        q = search.strip().lower()
        items = [
            b
            for b in items
            if q in b["medicine_name"].lower()
            or q in b["generic_name"].lower()
            or q in b["sku"].lower()
            or q in b["batch_number"].lower()
            or q in b["branch_name"].lower()
        ]
    return items


@router.post("/batches", response_model=BatchEnrichedOut, status_code=status.HTTP_201_CREATED)
def create_batch(
    body: BatchCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Admin", "Pharmacist", "Partner Clinic")),
):
    """Add a new medicine batch (and create the medicine SKU if inline fields are provided)."""
    if body.expiry_date <= body.manufacture_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Expiry date must be after manufacture date.",
        )

    branch = db.query(Branch).filter(Branch.id == body.branch_id).first()
    if not branch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found.")

    med: Medicine | None = None
    if body.medicine_id is not None:
        med = db.query(Medicine).filter(Medicine.id == body.medicine_id).first()
    elif body.sku:
        med = db.query(Medicine).filter(Medicine.sku == body.sku.strip()).first()

    if med is None:
        if not (body.sku and body.medicine_name):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Provide an existing medicine_id or both sku and medicine_name.",
            )
        med = Medicine(
            sku=body.sku.strip(),
            name=body.medicine_name.strip(),
            generic_name=(body.generic_name or body.medicine_name).strip(),
            category=(body.category or "General").strip(),
            storage_condition=(body.storage_condition or "Ambient (15-25°C)").strip(),
            is_otc=body.is_otc,
        )
        db.add(med)
        db.flush()

    initial_status = "Expired" if body.expiry_date <= date.today() else "Active"
    batch = MedicineBatch(
        medicine_id=med.id,
        branch_id=branch.id,
        batch_number=body.batch_number.strip(),
        initial_quantity=body.initial_quantity,
        current_quantity=body.initial_quantity,
        unit_cost=body.unit_cost,
        manufacture_date=body.manufacture_date,
        expiry_date=body.expiry_date,
        status=initial_status,
    )
    db.add(batch)
    db.flush()
    db.add(
        AuditLog(
            actor_email=user.email,
            action="BATCH_CREATED",
            entity_type="MedicineBatch",
            entity_id=str(batch.id),
            details=f"Added batch {batch.batch_number} ({med.name}, qty={batch.initial_quantity}) at {branch.name}",
        )
    )
    db.commit()

    enriched = [b for b in enrich_batches(db) if b["id"] == batch.id]
    return enriched[0]


@router.patch("/batches/{batch_id}", response_model=BatchEnrichedOut)
def update_batch(
    batch_id: int,
    body: BatchUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Admin", "Pharmacist")),
):
    """Update quantity, unit cost, expiry date, or status of an existing batch."""
    batch = db.query(MedicineBatch).filter(MedicineBatch.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Batch not found.")

    if body.current_quantity is not None:
        batch.current_quantity = body.current_quantity
        if batch.current_quantity == 0 and body.status is None:
            batch.status = "Depleted"
    if body.unit_cost is not None:
        batch.unit_cost = body.unit_cost
    if body.expiry_date is not None:
        if body.expiry_date <= batch.manufacture_date:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Expiry date must be after manufacture date.",
            )
        batch.expiry_date = body.expiry_date
    if body.status is not None:
        batch.status = body.status

    db.add(
        AuditLog(
            actor_email=user.email,
            action="BATCH_UPDATED",
            entity_type="MedicineBatch",
            entity_id=str(batch.id),
            details=f"Updated batch {batch.batch_number} (qty={batch.current_quantity}, status={batch.status})",
        )
    )
    db.commit()
    enriched = [b for b in enrich_batches(db) if b["id"] == batch.id]
    return enriched[0]


@router.delete("/batches/{batch_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_batch(
    batch_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Admin")),
):
    """Delete a batch record (Admin only)."""
    batch = db.query(MedicineBatch).filter(MedicineBatch.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Batch not found.")
    db.query(DispensingLog).filter(DispensingLog.batch_id == batch_id).delete()
    db.add(
        AuditLog(
            actor_email=user.email,
            action="BATCH_DELETED",
            entity_type="MedicineBatch",
            entity_id=str(batch_id),
            details=f"Deleted batch {batch.batch_number}",
        )
    )
    db.delete(batch)
    db.commit()


@router.post("/dispense", response_model=DispenseResponse)
def dispense_fefo(
    body: DispenseRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Admin", "Pharmacist", "Partner Clinic")),
):
    """
    Dispense medicine using strict FEFO (First-Expired, First-Out):
    automatically selects earliest-expiring active non-expired batches at the branch.
    """
    today = date.today()
    eligible_batches = (
        db.query(MedicineBatch)
        .filter(
            MedicineBatch.medicine_id == body.medicine_id,
            MedicineBatch.branch_id == body.branch_id,
            MedicineBatch.status == "Active",
            MedicineBatch.current_quantity > 0,
            MedicineBatch.expiry_date > today,
        )
        .order_by(MedicineBatch.expiry_date.asc(), MedicineBatch.id.asc())
        .all()
    )

    total_available = sum(b.current_quantity for b in eligible_batches)
    if total_available < body.quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Insufficient valid non-expired stock at branch. Available: {total_available}, requested: {body.quantity}.",
        )

    remaining_to_take = body.quantity
    allocations: list[DispenseAllocation] = []
    now = datetime.now(timezone.utc)

    for b in eligible_batches:
        if remaining_to_take <= 0:
            break
        take = min(b.current_quantity, remaining_to_take)
        b.current_quantity -= take
        if b.current_quantity == 0:
            b.status = "Depleted"
        remaining_to_take -= take

        db.add(
            DispensingLog(
                batch_id=b.id,
                medicine_id=body.medicine_id,
                branch_id=body.branch_id,
                quantity_dispensed=take,
                dispensed_at=now,
                recorded_by_user_id=user.id,
                note=body.note or "FEFO Dispense",
            )
        )
        allocations.append(
            DispenseAllocation(
                batch_id=b.id,
                batch_number=b.batch_number,
                expiry_date=b.expiry_date,
                quantity_taken=take,
                remaining_in_batch=b.current_quantity,
            )
        )

    db.add(
        AuditLog(
            actor_email=user.email,
            action="FEFO_DISPENSE",
            entity_type="Medicine",
            entity_id=str(body.medicine_id),
            details=f"Dispensed {body.quantity} units at branch_id={body.branch_id} across {len(allocations)} FEFO batch(es)",
        )
    )
    db.commit()

    return DispenseResponse(
        medicine_id=body.medicine_id,
        branch_id=body.branch_id,
        total_dispensed=body.quantity,
        allocations=allocations,
    )


@router.post("/batches/import-csv")
async def import_batches_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Admin", "Pharmacist")),
):
    """
    Bulk-import medicine batches from CSV.
    Required columns: sku, medicine_name, category, branch_code, batch_number,
    quantity, unit_cost, manufacture_date, expiry_date
    Optional columns: generic_name, storage_condition, is_otc
    """
    raw = await file.read()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV file must be UTF-8 encoded.",
        ) from exc

    reader = csv.DictReader(io.StringIO(text))
    required = {
        "sku",
        "medicine_name",
        "category",
        "branch_code",
        "batch_number",
        "quantity",
        "unit_cost",
        "manufacture_date",
        "expiry_date",
    }
    if not reader.fieldnames or not required.issubset(set(reader.fieldnames)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Missing required CSV columns. Expected: {', '.join(sorted(required))}",
        )

    branches_by_code = {b.code.upper(): b for b in db.query(Branch).all()}
    meds_by_sku = {m.sku.upper(): m for m in db.query(Medicine).all()}

    imported = 0
    errors: list[str] = []
    today = date.today()

    for row_idx, row in enumerate(reader, start=2):
        try:
            sku = (row["sku"] or "").strip()
            branch_code = (row["branch_code"] or "").strip().upper()
            branch = branches_by_code.get(branch_code)
            if not branch:
                errors.append(f"Row {row_idx}: Unknown branch_code '{branch_code}'.")
                continue

            med = meds_by_sku.get(sku.upper())
            if not med:
                med = Medicine(
                    sku=sku,
                    name=row["medicine_name"].strip(),
                    generic_name=(row.get("generic_name") or row["medicine_name"]).strip(),
                    category=row["category"].strip(),
                    storage_condition=(row.get("storage_condition") or "Ambient (15-25°C)").strip(),
                    is_otc=str(row.get("is_otc", "false")).strip().lower() in ("true", "1", "yes"),
                )
                db.add(med)
                db.flush()
                meds_by_sku[sku.upper()] = med

            qty = int(row["quantity"])
            cost = float(row["unit_cost"])
            mfg = date.fromisoformat(row["manufacture_date"].strip())
            exp = date.fromisoformat(row["expiry_date"].strip())
            if qty <= 0 or cost <= 0 or exp <= mfg:
                errors.append(f"Row {row_idx}: Invalid quantity, cost, or date order.")
                continue

            db.add(
                MedicineBatch(
                    medicine_id=med.id,
                    branch_id=branch.id,
                    batch_number=row["batch_number"].strip(),
                    initial_quantity=qty,
                    current_quantity=qty,
                    unit_cost=cost,
                    manufacture_date=mfg,
                    expiry_date=exp,
                    status="Expired" if exp <= today else "Active",
                )
            )
            imported += 1
        except Exception as exc:
            errors.append(f"Row {row_idx}: {exc}")

    db.add(
        AuditLog(
            actor_email=user.email,
            action="CSV_IMPORT",
            entity_type="MedicineBatch",
            entity_id="bulk",
            details=f"Imported {imported} batches from {file.filename} ({len(errors)} errors)",
        )
    )
    db.commit()
    return {"imported": imported, "errors": errors}


@router.get("/batches/export-csv")
def export_batches_csv(
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    """Export all live ML-enriched batches as a downloadable CSV report."""
    batches = enrich_batches(db)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Batch Number",
            "SKU",
            "Medicine Name",
            "Category",
            "Branch Code",
            "Branch Name",
            "Current Quantity",
            "Unit Cost",
            "Total Value",
            "Expiry Date",
            "Days To Expiry",
            "Predicted Daily Demand",
            "Projected Waste Units",
            "Projected Waste Value",
            "Risk Score",
            "Risk Tier",
            "Recommended Action",
        ]
    )
    for b in batches:
        writer.writerow(
            [
                b["batch_number"],
                b["sku"],
                b["medicine_name"],
                b["category"],
                b["branch_code"],
                b["branch_name"],
                b["current_quantity"],
                b["unit_cost"],
                b["total_value"],
                b["expiry_date"].isoformat(),
                b["days_to_expiry"],
                b["predicted_daily_demand"],
                b["projected_waste_units"],
                b["projected_waste_value"],
                b["risk_score"],
                b["risk_tier"],
                b["recommended_action"],
            ]
        )

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=medicycle_inventory_report.csv"},
    )
