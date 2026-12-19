"""Dashboard summary and CSV report export endpoints."""

from __future__ import annotations

import csv
import io
from collections import defaultdict
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.dependencies import require_roles
from app.db.session import get_db
from app.models.entities import Patient, Screening, User
from app.services.screening_service import screening_to_out

router = APIRouter(tags=["dashboard-reports"])


@router.get("/dashboard/summary")
def get_dashboard_summary(
    date_from: Optional[datetime] = Query(default=None),
    date_to: Optional[datetime] = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
) -> dict:
    stmt = (
        select(Screening)
        .options(joinedload(Screening.patient), joinedload(Screening.model_version))
        .order_by(Screening.created_at.desc())
    )
    if date_from is not None:
        stmt = stmt.where(Screening.created_at >= date_from)
    if date_to is not None:
        stmt = stmt.where(Screening.created_at <= date_to)

    screenings = db.scalars(stmt).all()
    total = len(screenings)
    class_0_count = sum(1 for s in screenings if s.prediction == 0)
    class_1_count = sum(1 for s in screenings if s.prediction == 1)
    quick_count = sum(1 for s in screenings if s.screening_type == "quick")
    full_count = sum(1 for s in screenings if s.screening_type == "full")

    total_patients = db.scalar(select(func.count(Patient.id)).where(Patient.archived_at.is_(None))) or 0

    daily_map: dict[str, dict[str, int]] = defaultdict(lambda: {"total": 0, "class_0": 0, "class_1": 0})
    for s in screenings:
        day_key = s.created_at.strftime("%Y-%m-%d")
        daily_map[day_key]["total"] += 1
        if s.prediction == 1:
            daily_map[day_key]["class_1"] += 1
        else:
            daily_map[day_key]["class_0"] += 1

    trend = [
        {"date": day, **counts}
        for day, counts in sorted(daily_map.items())
    ]

    recent = [screening_to_out(s).model_dump(mode="json") for s in screenings[:10]]

    return {
        "total_screenings": total,
        "total_patients": int(total_patients),
        "class_0_count": class_0_count,
        "class_1_count": class_1_count,
        "quick_count": quick_count,
        "full_count": full_count,
        "trend": trend,
        "recent_screenings": recent,
        "analytics_note": (
            "Statistik ini hanya mencerminkan catatan skrining yang tersimpan pada aplikasi, "
            "bukan estimasi prevalensi diabetes pada populasi umum."
        ),
    }


@router.get("/reports/screenings.csv")
def export_screenings_csv(
    date_from: Optional[datetime] = Query(default=None),
    date_to: Optional[datetime] = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
) -> StreamingResponse:
    stmt = (
        select(Screening)
        .options(joinedload(Screening.patient), joinedload(Screening.model_version))
        .order_by(Screening.created_at.desc())
    )
    if date_from is not None:
        stmt = stmt.where(Screening.created_at >= date_from)
    if date_to is not None:
        stmt = stmt.where(Screening.created_at <= date_to)

    rows = db.scalars(stmt).all()

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([
        "screening_id",
        "created_at",
        "patient_code",
        "patient_name",
        "screening_type",
        "prediction",
        "result_label",
        "model_key",
        "model_version",
        "notes",
    ])
    for s in rows:
        writer.writerow([
            str(s.id),
            s.created_at.isoformat(),
            s.patient.patient_code if s.patient else "",
            s.patient.display_name if s.patient else "",
            s.screening_type,
            s.prediction,
            s.result_label,
            s.model_version.model_key,
            s.model_version.version,
            s.notes or "",
        ])

    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": "attachment; filename=screenings_report.csv"},
    )
