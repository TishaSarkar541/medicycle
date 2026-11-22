"""Realistic database seeder for MediCycle branches, medicines, batches, and 90-day dispensing logs."""

from __future__ import annotations

import random
from datetime import date, datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.database import SessionLocal, engine, Base
from app.models import Branch, DispensingLog, Medicine, MedicineBatch, TransferOrder


def seed_database(db: Session, force: bool = False) -> dict[str, int]:
    """Populate database with realistic clinical network data if empty."""
    existing_branches = db.query(Branch).count()
    if existing_branches > 0 and not force:
        return {
            "branches": existing_branches,
            "medicines": db.query(Medicine).count(),
            "batches": db.query(MedicineBatch).count(),
            "logs": db.query(DispensingLog).count(),
        }

    if force:
        db.query(TransferOrder).delete()
        db.query(DispensingLog).delete()
        db.query(MedicineBatch).delete()
        db.query(Medicine).delete()
        db.query(Branch).delete()
        db.commit()

    rng = random.Random(42)
    today = date.today()

    branches_data = [
        {
            "name": "Central Pharmacy Hub",
            "code": "HUB-01",
            "city": "Bengaluru",
            "region": "South Hub",
            "latitude": 12.9716,
            "longitude": 77.5946,
            "branch_type": "Central Hub",
            "lead_time_days": 2,
        },
        {
            "name": "St. Jude Metro Hospital",
            "code": "HSP-02",
            "city": "Hyderabad",
            "region": "Deccan",
            "latitude": 17.3850,
            "longitude": 78.4867,
            "branch_type": "Hospital Pharmacy",
            "lead_time_days": 3,
        },
        {
            "name": "Mercy Care Clinic",
            "code": "CLN-03",
            "city": "Chennai",
            "region": "Coastal",
            "latitude": 13.0827,
            "longitude": 80.2707,
            "branch_type": "Community Clinic",
            "lead_time_days": 3,
        },
        {
            "name": "Apex Medical Center",
            "code": "HSP-04",
            "city": "Pune",
            "region": "West",
            "latitude": 18.5204,
            "longitude": 73.8567,
            "branch_type": "Hospital Pharmacy",
            "lead_time_days": 4,
        },
        {
            "name": "Horizon Community Clinic",
            "code": "CLN-05",
            "city": "Mysuru",
            "region": "South Hub",
            "latitude": 12.2958,
            "longitude": 76.6394,
            "branch_type": "Community Clinic",
            "lead_time_days": 2,
        },
        {
            "name": "LifeSpring Regional Care",
            "code": "HSP-06",
            "city": "Kochi",
            "region": "Malabar",
            "latitude": 9.9312,
            "longitude": 76.2673,
            "branch_type": "Hospital Pharmacy",
            "lead_time_days": 4,
        },
    ]
    branches = [Branch(**b) for b in branches_data]
    db.add_all(branches)
    db.flush()

    medicines_data = [
        ("MED-VAC-101", "VaxShield Influenza Quadrivalent", "Influenza Vaccine", "Vaccines", "Cold Chain (2-8°C)", False, 14, "doses"),
        ("MED-VAC-102", "PneumoGuard PCV-13", "Pneumococcal Conjugate", "Vaccines", "Cold Chain (2-8°C)", False, 14, "doses"),
        ("MED-ABX-201", "Augmentin Duo 625mg", "Amoxicillin + Clavulanate", "Antibiotics", "Ambient (15-25°C)", False, 10, "strips"),
        ("MED-ABX-202", "AzithroMax 500mg", "Azithromycin", "Antibiotics", "Ambient (15-25°C)", False, 10, "strips"),
        ("MED-CRD-301", "CardioStat Atorva 20mg", "Atorvastatin", "Cardiovascular", "Ambient (15-25°C)", False, 14, "packs"),
        ("MED-CRD-302", "TelmiPress 40mg", "Telmisartan", "Cardiovascular", "Ambient (15-25°C)", False, 14, "packs"),
        ("MED-DIA-401", "GlucoPen Rapid Insulin", "Insulin Aspart", "Diabetes Care", "Cold Chain (2-8°C)", False, 12, "pens"),
        ("MED-DIA-402", "MetForm SR 500mg", "Metformin Hydrochloride", "Diabetes Care", "Ambient (15-25°C)", False, 14, "packs"),
        ("MED-BIO-501", "MabCare Adalimumab 40mg", "Adalimumab", "Biologics", "Cold Chain (2-8°C)", False, 15, "syringes"),
        ("MED-OTC-601", "ParaRelief Rapid 500mg", "Paracetamol", "Analgesics & OTC", "Ambient (15-25°C)", True, 7, "boxes"),
        ("MED-OTC-602", "Cetirizine Allergy 10mg", "Cetirizine", "Analgesics & OTC", "Ambient (15-25°C)", True, 7, "boxes"),
        ("MED-OTC-603", "VitaShield D3 + Zinc", "Cholecalciferol + Zinc", "Analgesics & OTC", "Ambient (15-25°C)", True, 10, "bottles"),
    ]
    medicines = [
        Medicine(
            sku=sku,
            name=name,
            generic_name=gen,
            category=cat,
            storage_condition=stor,
            is_otc=otc,
            safety_stock_days=ssd,
            unit_label=ul,
        )
        for sku, name, gen, cat, stor, otc, ssd, ul in medicines_data
    ]
    db.add_all(medicines)
    db.flush()

    # Deliberately create realistic imbalances:
    # - Central Hub & Horizon Clinic have some near-expiry surplus in certain meds
    # - St. Jude Metro & Apex Medical have high dispensing velocity and low stock
    # - Plus healthy batches and 1 expired quarantine batch for full lifecycle visibility
    unit_costs = {
        "MED-VAC-101": 22.5,
        "MED-VAC-102": 38.0,
        "MED-ABX-201": 8.4,
        "MED-ABX-202": 7.2,
        "MED-CRD-301": 11.5,
        "MED-CRD-302": 9.8,
        "MED-DIA-401": 29.0,
        "MED-DIA-402": 5.5,
        "MED-BIO-501": 145.0,
        "MED-OTC-601": 4.2,
        "MED-OTC-602": 3.8,
        "MED-OTC-603": 6.5,
    }

    batch_specs = [
        # (med_idx, branch_idx, qty, initial_qty, days_to_expiry, suffix)
        (0, 0, 420, 500, 34, "A1"),   # Surplus VaxShield at Central Hub (low local velocity)
        (0, 1, 35, 220, 110, "B1"),   # Low VaxShield at St. Jude (high velocity -> LP target!)
        (0, 3, 25, 180, 95, "C1"),    # Low VaxShield at Apex (high velocity -> LP target!)
        (1, 4, 240, 280, 42, "A2"),   # Surplus PneumoGuard at Horizon Clinic
        (1, 1, 28, 150, 140, "B2"),   # High velocity at St. Jude
        (2, 0, 620, 750, 28, "A3"),   # Near-expiry Augmentin surplus at Central
        (2, 2, 40, 300, 88, "C3"),    # High demand at Mercy Care Clinic
        (2, 5, 45, 240, 120, "D3"),   # High demand at LifeSpring
        (3, 1, 190, 240, 130, "A4"),
        (3, 3, 310, 360, 48, "B4"),   # Near-expiry AzithroMax at Apex
        (3, 0, 60, 320, 145, "C4"),
        (4, 0, 280, 340, 165, "A5"),
        (4, 2, 165, 210, 72, "B5"),   # Watch tier
        (5, 3, 210, 260, 150, "A6"),
        (5, 5, 195, 240, 54, "B6"),
        (6, 0, 310, 360, 38, "A7"),   # Near-expiry Rapid Insulin at Central
        (6, 1, 24, 200, 125, "B7"),   # Deficit at St. Jude -> urgent LP transfer
        (6, 2, 22, 180, 115, "C7"),   # Deficit at Mercy Care
        (7, 4, 480, 520, 180, "A8"),
        (7, 1, 95, 250, 82, "B8"),
        (8, 0, 58, 70, 44, "A9"),     # High-value Biologics near expiry at Central
        (8, 1, 6, 45, 110, "B9"),     # High demand Biologics at St. Jude
        (9, 2, 540, 600, 32, "A10"),  # OTC near expiry -> smart markdown + transfer
        (9, 0, 80, 350, 160, "B10"),
        (10, 4, 410, 460, 40, "A11"), # OTC near expiry
        (10, 3, 55, 280, 155, "B11"),
        (11, 5, 290, 340, 76, "A12"), # Watch OTC
        (11, 0, 220, 260, 200, "B12"),
        (3, 4, 18, 120, -4, "EXP1"),  # 1 expired batch for audit/quarantine workflow
    ]

    batches: list[MedicineBatch] = []
    for med_idx, br_idx, qty, init_qty, dte, suffix in batch_specs:
        med = medicines[med_idx]
        br = branches[br_idx]
        exp_date = today + timedelta(days=dte)
        mfg_date = exp_date - timedelta(days=365)
        batch = MedicineBatch(
            medicine_id=med.id,
            branch_id=br.id,
            batch_number=f"MC-{med.sku.split('-')[-1]}-{suffix}",
            initial_quantity=init_qty,
            current_quantity=qty,
            unit_cost=unit_costs[med.sku],
            manufacture_date=mfg_date,
            expiry_date=exp_date,
            status="Expired" if dte <= 0 else "Active",
        )
        batches.append(batch)

    db.add_all(batches)
    db.flush()

    # Create 90 days of realistic dispensing logs tailored to branch demand profiles
    # Base daily demand per (med_idx, br_idx)
    high_demand_pairs = {
        (0, 1): 9.5, (0, 3): 7.5, (0, 0): 1.4,
        (1, 1): 6.2, (1, 4): 1.1,
        (2, 2): 10.5, (2, 5): 8.0, (2, 0): 2.0,
        (3, 0): 8.5, (3, 3): 1.5, (3, 1): 4.2,
        (4, 0): 5.0, (4, 2): 2.8,
        (5, 3): 4.5, (5, 5): 1.8,
        (6, 1): 8.2, (6, 2): 6.5, (6, 0): 1.2,
        (7, 4): 6.0, (7, 1): 5.5,
        (8, 1): 1.6, (8, 0): 0.25,
        (9, 0): 11.0, (9, 2): 2.1,
        (10, 3): 7.8, (10, 4): 1.5,
        (11, 5): 3.2, (11, 0): 3.5,
    }

    batch_lookup = {(b.medicine_id, b.branch_id): b for b in batches}
    logs: list[DispensingLog] = []
    now = datetime.now(timezone.utc)

    for day_offset in range(89, -1, -1):
        day_dt = now - timedelta(days=day_offset)
        weekday_mult = 0.8 if day_dt.weekday() >= 5 else 1.08
        # Slight upward trend over 90 days for realism
        trend_mult = 0.92 + 0.16 * ((90 - day_offset) / 90.0)

        for (med_idx, br_idx), base_rate in high_demand_pairs.items():
            med = medicines[med_idx]
            br = branches[br_idx]
            b = batch_lookup.get((med.id, br.id))
            if not b:
                continue
            expected = base_rate * weekday_mult * trend_mult
            qty = max(0, int(round(rng.gauss(expected, max(0.4, expected * 0.18)))))
            if qty > 0:
                logs.append(
                    DispensingLog(
                        batch_id=b.id,
                        medicine_id=med.id,
                        branch_id=br.id,
                        quantity_dispensed=qty,
                        dispensed_at=day_dt.replace(hour=10 + (med_idx % 8), minute=15),
                        note="Historical clinic dispensing record",
                    )
                )

    db.add_all(logs)
    db.flush()

    # Seed 2 historical completed transfers so "Waste Prevented Value" reflects real completed actions too
    completed_seed = [
        TransferOrder(
            medicine_id=medicines[0].id,
            source_batch_id=batches[0].id,
            source_branch_id=branches[0].id,
            target_branch_id=branches[1].id,
            quantity=120,
            estimated_savings=2540.0,
            distance_km=569.0,
            ai_rationale="Historical completed FEFO transfer preventing vaccine expiry.",
            status="Completed",
            created_at=now - timedelta(days=18),
            executed_at=now - timedelta(days=17),
        ),
        TransferOrder(
            medicine_id=medicines[6].id,
            source_batch_id=batches[15].id,
            source_branch_id=branches[0].id,
            target_branch_id=branches[2].id,
            quantity=95,
            estimated_savings=2612.5,
            distance_km=290.1,
            ai_rationale="Historical completed insulin balancing from Central Hub to Mercy Care.",
            status="Completed",
            created_at=now - timedelta(days=9),
            executed_at=now - timedelta(days=8),
        ),
    ]
    db.add_all(completed_seed)
    db.commit()

    return {
        "branches": len(branches),
        "medicines": len(medicines),
        "batches": len(batches),
        "logs": len(logs),
    }


def main() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        counts = seed_database(db, force=False)
        print(f"MediCycle database ready: {counts}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
