import uuid
from pathlib import Path
from typing import Optional
from sqlalchemy.orm import Session

from app.ai.damage_analyzer import classify_damage_and_zones, compute_change_map
from app.ai.demo_generator import generate_demo_satellite_pair
from app.ai.detector import detect_buildings
from app.config import REPORTS_DIR, SAMPLES_DIR, SUPPORTED_DISASTERS, UPLOADS_DIR
from app.models.db_models import Assessment, DetectedBuilding, PriorityZone
from app.services.image_validation import (
    check_image_alignment,
    load_and_normalize_pair,
    validate_image_file,
)
from app.services.report_service import generate_pdf_report


def run_assessment_pipeline(
    db: Session,
    title: str,
    disaster_type: str,
    location_name: str,
    pre_path: Path,
    post_path: Path,
    pre_filename: str,
    post_filename: str,
    is_demo: bool = False,
) -> Assessment:
    """
    Execute the complete end-to-end assessment pipeline:
    1. Validate both satellite images
    2. Normalize & check scene alignment
    3. Detect buildings & compute change map (only classify damage if alignment passed)
    4. Persist Assessment, DetectedBuildings, and PriorityZones in SQLite
    5. Generate PDF report
    """
    if disaster_type not in SUPPORTED_DISASTERS:
        raise ValueError(f"Unsupported disaster type '{disaster_type}'. Must be one of {SUPPORTED_DISASTERS}.")

    pre_val = validate_image_file(pre_path, pre_filename)
    if not pre_val.valid:
        raise ValueError(f"Pre-disaster image validation failed: {pre_val.error}")

    post_val = validate_image_file(post_path, post_filename)
    if not post_val.valid:
        raise ValueError(f"Post-disaster image validation failed: {post_val.error}")

    pre_img, post_img = load_and_normalize_pair(pre_path, post_path)
    alignment_passed, alignment_score, alignment_notes = check_image_alignment(
        pre_img,
        post_img,
        (pre_val.width, pre_val.height),
        (post_val.width, post_val.height),
    )

    run_uid = uuid.uuid4().hex[:10]
    run_dir = UPLOADS_DIR / f"processed_{run_uid}"
    run_dir.mkdir(parents=True, exist_ok=True)

    comparison_path = run_dir / "comparison_heatmap.png"
    detected_path = run_dir / "detected_buildings.png"
    overlay_path = run_dir / "damage_overlay.png"

    buildings_boxes, ai_mode = detect_buildings(pre_img, is_demo=is_demo)
    change_map, mean_change_score = compute_change_map(pre_img, post_img, disaster_type)

    if alignment_passed:
        classified_buildings, zones = classify_damage_and_zones(
            pre_img=pre_img,
            post_img=post_img,
            buildings=buildings_boxes,
            change_map=change_map,
            disaster_type=disaster_type,
            out_comparison_path=comparison_path,
            out_detected_path=detected_path,
            out_overlay_path=overlay_path,
        )
        notes = (
            "Preliminary AI damage estimates generated from pre/post satellite comparison. "
            "Human analyst verification is required."
        )
    else:
        # Do NOT classify image differences as disaster damage when alignment fails!
        import cv2

        cv2.imwrite(str(detected_path), pre_img)
        cv2.imwrite(str(comparison_path), post_img)
        cv2.imwrite(str(overlay_path), post_img)
        classified_buildings = []
        zones = []
        notes = (
            "Alignment check failed. Image differences were NOT classified as disaster damage "
            "to prevent false positives from mismatched scenes."
        )

    total_b = len(classified_buildings)
    undamaged = sum(1 for b in classified_buildings if b.damage_category == "GREEN")
    minor = sum(1 for b in classified_buildings if b.damage_category == "YELLOW")
    moderate = sum(1 for b in classified_buildings if b.damage_category == "ORANGE")
    severe = sum(1 for b in classified_buildings if b.damage_category == "RED")
    affected_pct = round(((minor + moderate + severe) / total_b * 100.0), 1) if total_b > 0 else 0.0
    critical_zones = sum(1 for z in zones if z.priority_level in ("CRITICAL", "HIGH"))

    assessment = Assessment(
        title=title.strip() or f"{disaster_type} Assessment",
        disaster_type=disaster_type,
        location_name=location_name.strip() or ("Demonstration Sector (Synthetic)" if is_demo else "Uploaded Satellite Area"),
        is_demo=is_demo,
        ai_mode=ai_mode,
        status="completed" if alignment_passed else "alignment_failed",
        pre_image_path=str(pre_path),
        post_image_path=str(post_path),
        comparison_image_path=str(comparison_path),
        detected_image_path=str(detected_path),
        damage_overlay_image_path=str(overlay_path),
        pre_image_meta=pre_val.model_dump(),
        post_image_meta=post_val.model_dump(),
        alignment_score=alignment_score,
        alignment_passed=alignment_passed,
        alignment_notes=alignment_notes,
        mean_change_score=mean_change_score,
        total_buildings=total_b,
        undamaged_count=undamaged,
        minor_damage_count=minor,
        moderate_damage_count=moderate,
        severe_damage_count=severe,
        affected_percentage=affected_pct,
        critical_zones_count=critical_zones,
        has_geo_coords=False,  # Standard PNG/JPG uploads do not carry GeoTIFF projection
        notes=notes,
    )
    db.add(assessment)
    db.flush()

    for cb in classified_buildings:
        db.add(
            DetectedBuilding(
                assessment_id=assessment.id,
                building_code=cb.building_code,
                bbox_x=cb.bbox_x,
                bbox_y=cb.bbox_y,
                bbox_w=cb.bbox_w,
                bbox_h=cb.bbox_h,
                confidence=cb.confidence,
                change_score=cb.change_score,
                damage_category=cb.damage_category,
                damage_label=cb.damage_label,
                zone_code=cb.zone_code,
                lat=None,
                lng=None,
            )
        )

    for z in zones:
        db.add(
            PriorityZone(
                assessment_id=assessment.id,
                zone_code=z.zone_code,
                name=z.name,
                priority_level=z.priority_level,
                color=z.color,
                building_count=z.building_count,
                severe_count=z.severe_count,
                moderate_count=z.moderate_count,
                minor_count=z.minor_count,
                undamaged_count=z.undamaged_count,
                damage_ratio=z.damage_ratio,
                center_x_pct=z.center_x_pct,
                center_y_pct=z.center_y_pct,
                radius_pct=z.radius_pct,
                summary=z.summary,
            )
        )

    db.commit()
    db.refresh(assessment)

    report_file = REPORTS_DIR / f"assessment_report_{assessment.id}.pdf"
    generate_pdf_report(assessment, report_file)
    assessment.report_path = str(report_file)
    db.commit()
    db.refresh(assessment)
    return assessment


def run_demo_assessment(db: Session, disaster_type: str, title: Optional[str] = None) -> Assessment:
    """Create a clearly labelled demonstration assessment with synthetic satellite imagery."""
    if disaster_type not in SUPPORTED_DISASTERS:
        raise ValueError(f"Unsupported disaster type '{disaster_type}'.")

    uid = uuid.uuid4().hex[:8]
    pre_path = SAMPLES_DIR / f"demo_{disaster_type.lower()}_{uid}_pre.png"
    post_path = SAMPLES_DIR / f"demo_{disaster_type.lower()}_{uid}_post.png"
    generate_demo_satellite_pair(disaster_type, pre_path, post_path)

    demo_title = title.strip() if title else f"[DEMO] {disaster_type} Satellite Assessment"
    return run_assessment_pipeline(
        db=db,
        title=demo_title,
        disaster_type=disaster_type,
        location_name=f"Demonstration Sector — {disaster_type} Scenario",
        pre_path=pre_path,
        post_path=post_path,
        pre_filename=pre_path.name,
        post_filename=post_path.name,
        is_demo=True,
    )
