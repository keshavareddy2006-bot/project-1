import shutil
import uuid
from pathlib import Path
from typing import List
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.config import PROJECT_ROOT, REPORTS_DIR, SUPPORTED_DISASTERS, UPLOADS_DIR, YOLO_WEIGHTS_PATH
from app.database.db import get_db
from app.models.db_models import Assessment
from app.models.schemas import (
    AssessmentDetailOut,
    AssessmentSummaryOut,
    DashboardStatsOut,
    DemoAssessmentRequest,
    ImageValidationResult,
)
from app.services.assessment_service import run_assessment_pipeline, run_demo_assessment
from app.services.image_validation import validate_image_file
from app.services.report_service import generate_pdf_report

router = APIRouter(prefix="/api", tags=["Assessments"])


def _to_file_url(path_str: str | None) -> str | None:
    if not path_str:
        return None
    p = Path(path_str).resolve()
    try:
        rel = p.relative_to(PROJECT_ROOT.resolve())
        return f"/files/{rel.as_posix()}"
    except ValueError:
        return None


def _serialize_summary(a: Assessment) -> AssessmentSummaryOut:
    return AssessmentSummaryOut(
        id=a.id,
        title=a.title,
        disaster_type=a.disaster_type,
        location_name=a.location_name,
        is_demo=a.is_demo,
        ai_mode=a.ai_mode,
        status=a.status,
        created_at=a.created_at,
        total_buildings=a.total_buildings,
        undamaged_count=a.undamaged_count,
        minor_damage_count=a.minor_damage_count,
        moderate_damage_count=a.moderate_damage_count,
        severe_damage_count=a.severe_damage_count,
        affected_percentage=a.affected_percentage,
        critical_zones_count=a.critical_zones_count,
        alignment_passed=a.alignment_passed,
        alignment_score=a.alignment_score,
        has_geo_coords=a.has_geo_coords,
        report_url=f"/api/assessments/{a.id}/report" if a.report_path else None,
    )


def _serialize_detail(a: Assessment) -> AssessmentDetailOut:
    summary = _serialize_summary(a)
    return AssessmentDetailOut(
        **summary.model_dump(),
        pre_image_url=_to_file_url(a.pre_image_path) or "",
        post_image_url=_to_file_url(a.post_image_path) or "",
        comparison_image_url=_to_file_url(a.comparison_image_path),
        detected_image_url=_to_file_url(a.detected_image_path),
        damage_overlay_image_url=_to_file_url(a.damage_overlay_image_path),
        pre_image_meta=a.pre_image_meta or {},
        post_image_meta=a.post_image_meta or {},
        alignment_notes=a.alignment_notes or "",
        mean_change_score=a.mean_change_score or 0.0,
        notes=a.notes or "",
        buildings=a.buildings,
        zones=a.zones,
    )


@router.get("/health")
def health_check():
    return {
        "status": "ok",
        "yolo_weights_loaded": YOLO_WEIGHTS_PATH.exists(),
        "ai_engine": (
            "YOLOv8 Aerial Weights"
            if YOLO_WEIGHTS_PATH.exists()
            else "OpenCV Computer Vision + Demo Mode Ready"
        ),
        "supported_disasters": SUPPORTED_DISASTERS,
    }


@router.get("/dashboard", response_model=DashboardStatsOut)
def get_dashboard_stats(db: Session = Depends(get_db)):
    assessments = db.query(Assessment).order_by(desc(Assessment.created_at)).all()

    total_areas = len(assessments)
    total_buildings = sum(a.total_buildings for a in assessments)
    undamaged = sum(a.undamaged_count for a in assessments)
    minor = sum(a.minor_damage_count for a in assessments)
    moderate = sum(a.moderate_damage_count for a in assessments)
    severe = sum(a.severe_damage_count for a in assessments)
    critical_zones = sum(a.critical_zones_count for a in assessments)

    disaster_breakdown = []
    for dtype in SUPPORTED_DISASTERS:
        subset = [a for a in assessments if a.disaster_type == dtype]
        disaster_breakdown.append(
            {
                "disaster_type": dtype,
                "assessments": len(subset),
                "buildings": sum(a.total_buildings for a in subset),
                "severe": sum(a.severe_damage_count for a in subset),
            }
        )

    severity_breakdown = [
        {"name": "No Visible Damage", "category": "GREEN", "count": undamaged, "color": "#22C55E"},
        {"name": "Minor Damage", "category": "YELLOW", "count": minor, "color": "#EAB308"},
        {"name": "Moderate Damage", "category": "ORANGE", "count": moderate, "color": "#F97316"},
        {"name": "Severe Damage", "category": "RED", "count": severe, "color": "#EF4444"},
    ]

    return DashboardStatsOut(
        total_analyzed_areas=total_areas,
        total_detected_buildings=total_buildings,
        undamaged_buildings=undamaged,
        minor_damaged_buildings=minor,
        moderately_damaged_buildings=moderate,
        severely_damaged_buildings=severe,
        critical_priority_zones=critical_zones,
        recent_assessments=[_serialize_summary(a) for a in assessments[:6]],
        disaster_type_breakdown=disaster_breakdown,
        severity_breakdown=severity_breakdown,
    )


@router.post("/images/validate", response_model=ImageValidationResult)
async def validate_uploaded_image(file: UploadFile = File(...)):
    tmp_name = f"tmp_{uuid.uuid4().hex[:10]}_{Path(file.filename or 'upload.png').name}"
    tmp_path = UPLOADS_DIR / tmp_name
    try:
        with tmp_path.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        result = validate_image_file(tmp_path, file.filename or "upload.png")
        return result
    finally:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)


@router.post("/assessments/analyze", response_model=AssessmentDetailOut)
async def create_assessment(
    title: str = Form(...),
    disaster_type: str = Form(...),
    location_name: str = Form("Uploaded Satellite Area"),
    pre_image: UploadFile = File(...),
    post_image: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    if disaster_type not in SUPPORTED_DISASTERS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported disaster type '{disaster_type}'. Supported: {', '.join(SUPPORTED_DISASTERS)}",
        )

    uid = uuid.uuid4().hex[:10]
    pre_ext = Path(pre_image.filename or "pre.png").suffix.lower() or ".png"
    post_ext = Path(post_image.filename or "post.png").suffix.lower() or ".png"

    pre_path = UPLOADS_DIR / f"{uid}_pre{pre_ext}"
    post_path = UPLOADS_DIR / f"{uid}_post{post_ext}"

    try:
        with pre_path.open("wb") as f:
            shutil.copyfileobj(pre_image.file, f)
        with post_path.open("wb") as f:
            shutil.copyfileobj(post_image.file, f)

        assessment = run_assessment_pipeline(
            db=db,
            title=title,
            disaster_type=disaster_type,
            location_name=location_name,
            pre_path=pre_path,
            post_path=post_path,
            pre_filename=pre_image.filename or f"pre{pre_ext}",
            post_filename=post_image.filename or f"post{post_ext}",
            is_demo=False,
        )
        return _serialize_detail(assessment)
    except ValueError as exc:
        pre_path.unlink(missing_ok=True)
        post_path.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        pre_path.unlink(missing_ok=True)
        post_path.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail=f"Assessment processing error: {exc}") from exc


@router.post("/assessments/demo", response_model=AssessmentDetailOut)
def create_demo_assessment(payload: DemoAssessmentRequest, db: Session = Depends(get_db)):
    if payload.disaster_type not in SUPPORTED_DISASTERS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported disaster type '{payload.disaster_type}'. Supported: {', '.join(SUPPORTED_DISASTERS)}",
        )
    try:
        assessment = run_demo_assessment(db=db, disaster_type=payload.disaster_type, title=payload.title)
        return _serialize_detail(assessment)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Demo generation failed: {exc}") from exc


@router.get("/assessments", response_model=List[AssessmentSummaryOut])
def list_assessments(db: Session = Depends(get_db)):
    rows = db.query(Assessment).order_by(desc(Assessment.created_at)).all()
    return [_serialize_summary(a) for a in rows]


@router.get("/assessments/{assessment_id}", response_model=AssessmentDetailOut)
def get_assessment(assessment_id: int, db: Session = Depends(get_db)):
    a = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assessment not found.")
    return _serialize_detail(a)


@router.delete("/assessments/{assessment_id}")
def delete_assessment(assessment_id: int, db: Session = Depends(get_db)):
    a = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assessment not found.")

    # Clean up generated report if present
    if a.report_path:
        Path(a.report_path).unlink(missing_ok=True)

    db.delete(a)
    db.commit()
    return {"deleted": True, "id": assessment_id}


@router.get("/assessments/{assessment_id}/report")
def download_report(assessment_id: int, db: Session = Depends(get_db)):
    a = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assessment not found.")

    report_path = Path(a.report_path) if a.report_path else (REPORTS_DIR / f"assessment_report_{a.id}.pdf")
    if not report_path.exists():
        generate_pdf_report(a, report_path)
        a.report_path = str(report_path)
        db.commit()

    return FileResponse(
        path=str(report_path),
        media_type="application/pdf",
        filename=f"disaster_assessment_{a.id}_{a.disaster_type.lower()}.pdf",
    )
