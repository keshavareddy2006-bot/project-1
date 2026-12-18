from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Tuple
import cv2
import numpy as np

from app.ai.detector import BuildingBox


DAMAGE_COLORS_BGR = {
    "GREEN": (80, 175, 76),     # #4CAF50
    "YELLOW": (59, 215, 250),   # #FAD73B
    "ORANGE": (0, 152, 255),    # #FF9800
    "RED": (67, 67, 239),       # #EF4343
}

DAMAGE_LABELS = {
    "GREEN": "No Visible Damage",
    "YELLOW": "Minor Damage",
    "ORANGE": "Moderate Damage",
    "RED": "Severe Damage",
}

ZONE_COLORS = {
    "LOW": "#22C55E",
    "MEDIUM": "#EAB308",
    "HIGH": "#F97316",
    "CRITICAL": "#EF4444",
}


@dataclass
class ClassifiedBuilding:
    building_code: str
    bbox_x: int
    bbox_y: int
    bbox_w: int
    bbox_h: int
    confidence: float
    change_score: float
    damage_category: str
    damage_label: str
    zone_code: str


@dataclass
class ZoneSummary:
    zone_code: str
    name: str
    priority_level: str
    color: str
    building_count: int
    severe_count: int
    moderate_count: int
    minor_count: int
    undamaged_count: int
    damage_ratio: float
    center_x_pct: float
    center_y_pct: float
    radius_pct: float
    summary: str


def _match_brightness(source: np.ndarray, reference: np.ndarray) -> np.ndarray:
    """Normalize brightness/contrast of post image toward pre image in LAB space."""
    src_lab = cv2.cvtColor(source, cv2.COLOR_BGR2LAB).astype(np.float32)
    ref_lab = cv2.cvtColor(reference, cv2.COLOR_BGR2LAB).astype(np.float32)

    s_l = src_lab[:, :, 0]
    r_l = ref_lab[:, :, 0]
    s_std = max(float(s_l.std()), 1.0)
    r_std = float(r_l.std())

    src_lab[:, :, 0] = np.clip((s_l - s_l.mean()) * (r_std / s_std) + r_l.mean(), 0, 255)
    return cv2.cvtColor(src_lab.astype(np.uint8), cv2.COLOR_LAB2BGR)


def compute_change_map(pre_img: np.ndarray, post_img: np.ndarray, disaster_type: str) -> Tuple[np.ndarray, float]:
    """
    Compute a normalized [0..1] change intensity map between pre and post satellite images.
    Combines structural edge differences, LAB color shifts, and disaster-specific cues.
    """
    post_norm = _match_brightness(post_img, pre_img)

    pre_lab = cv2.cvtColor(pre_img, cv2.COLOR_BGR2LAB).astype(np.float32)
    post_lab = cv2.cvtColor(post_norm, cv2.COLOR_BGR2LAB).astype(np.float32)

    # Color / spectral difference
    color_diff = np.linalg.norm(pre_lab - post_lab, axis=2) / 150.0
    color_diff = np.clip(color_diff, 0.0, 1.0)

    # Structural edge difference
    pre_gray = cv2.cvtColor(pre_img, cv2.COLOR_BGR2GRAY)
    post_gray = cv2.cvtColor(post_norm, cv2.COLOR_BGR2GRAY)
    pre_edges = cv2.Canny(pre_gray, 50, 140).astype(np.float32) / 255.0
    post_edges = cv2.Canny(post_gray, 50, 140).astype(np.float32) / 255.0
    edge_diff = cv2.GaussianBlur(np.abs(pre_edges - post_edges), (9, 9), 0)
    edge_diff = np.clip(edge_diff * 2.2, 0.0, 1.0)

    # Local texture / pixel abs diff
    gray_diff = np.abs(pre_gray.astype(np.float32) - post_gray.astype(np.float32)) / 255.0
    gray_diff = cv2.GaussianBlur(gray_diff, (7, 7), 0)

    if disaster_type in ("Flood", "Tsunami"):
        change_map = 0.50 * color_diff + 0.30 * gray_diff + 0.20 * edge_diff
    elif disaster_type == "Wildfire":
        change_map = 0.55 * color_diff + 0.25 * gray_diff + 0.20 * edge_diff
    else:  # Earthquake
        change_map = 0.40 * edge_diff + 0.35 * color_diff + 0.25 * gray_diff

    change_map = np.clip(change_map, 0.0, 1.0)
    mean_score = round(float(change_map.mean()), 4)
    return change_map, mean_score


def classify_damage_and_zones(
    pre_img: np.ndarray,
    post_img: np.ndarray,
    buildings: List[BuildingBox],
    change_map: np.ndarray,
    disaster_type: str,
    out_comparison_path: Path,
    out_detected_path: Path,
    out_overlay_path: Path,
) -> Tuple[List[ClassifiedBuilding], List[ZoneSummary]]:
    """
    Classify each detected building into GREEN/YELLOW/ORANGE/RED damage severity,
    render annotated output images, and aggregate spatial priority zones.
    """
    h_img, w_img = pre_img.shape[:2]

    # 1. Generate Change Detection Heatmap Visualization
    heat_u8 = (change_map * 255).astype(np.uint8)
    heatmap_color = cv2.applyColorMap(heat_u8, cv2.COLORMAP_JET)
    comparison_vis = cv2.addWeighted(post_img, 0.58, heatmap_color, 0.42, 0)
    cv2.imwrite(str(out_comparison_path), comparison_vis)

    # 2. Render Detected Buildings Image
    detected_vis = pre_img.copy()
    overlay_vis = post_img.copy()

    classified: List[ClassifiedBuilding] = []
    zone_defs = [
        ("ZONE-A", "North-West Sector", 25.0, 25.0),
        ("ZONE-B", "North-East Sector", 75.0, 25.0),
        ("ZONE-C", "South-West Sector", 25.0, 75.0),
        ("ZONE-D", "South-East Sector", 75.0, 75.0),
    ]

    for b in buildings:
        x1 = max(0, b.x)
        y1 = max(0, b.y)
        x2 = min(w_img, b.x + b.w)
        y2 = min(h_img, b.y + b.h)

        roi = change_map[y1:y2, x1:x2]
        if roi.size == 0:
            score = 0.0
        else:
            # Blend mean and 80th percentile so partial roof collapse is captured
            score = float(0.55 * roi.mean() + 0.45 * np.percentile(roi, 80))
        score = round(min(1.0, max(0.0, score * 1.45)), 3)

        if score < 0.22:
            cat = "GREEN"
        elif score < 0.42:
            cat = "YELLOW"
        elif score < 0.64:
            cat = "ORANGE"
        else:
            cat = "RED"

        cx = (x1 + x2) / 2.0
        cy = (y1 + y2) / 2.0
        if cx < w_img / 2.0 and cy < h_img / 2.0:
            z_code = "ZONE-A"
        elif cx >= w_img / 2.0 and cy < h_img / 2.0:
            z_code = "ZONE-B"
        elif cx < w_img / 2.0 and cy >= h_img / 2.0:
            z_code = "ZONE-C"
        else:
            z_code = "ZONE-D"

        classified.append(
            ClassifiedBuilding(
                building_code=b.building_code,
                bbox_x=b.x,
                bbox_y=b.y,
                bbox_w=b.w,
                bbox_h=b.h,
                confidence=b.confidence,
                change_score=score,
                damage_category=cat,
                damage_label=DAMAGE_LABELS[cat],
                zone_code=z_code,
            )
        )

        # Draw on detected_vis (cyan boxes with ID & confidence)
        cv2.rectangle(detected_vis, (x1, y1), (x2, y2), (255, 220, 40), 2)
        cv2.putText(
            detected_vis,
            f"{b.building_code} ({int(b.confidence * 100)}%)",
            (x1, max(14, y1 - 5)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.38,
            (255, 240, 120),
            1,
            cv2.LINE_AA,
        )

        # Draw on overlay_vis (damage category color)
        color = DAMAGE_COLORS_BGR[cat]
        cv2.rectangle(overlay_vis, (x1, y1), (x2, y2), color, 2)
        cv2.putText(
            overlay_vis,
            f"{b.building_code}:{cat}",
            (x1, max(14, y1 - 5)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.38,
            color,
            1,
            cv2.LINE_AA,
        )

    cv2.imwrite(str(out_detected_path), detected_vis)
    cv2.imwrite(str(out_overlay_path), overlay_vis)

    # 3. Aggregate Priority Zones
    by_zone: Dict[str, List[ClassifiedBuilding]] = {z[0]: [] for z in zone_defs}
    for cb in classified:
        by_zone[cb.zone_code].append(cb)

    zones: List[ZoneSummary] = []
    for z_code, z_name, cx_pct, cy_pct in zone_defs:
        z_buildings = by_zone[z_code]
        total = len(z_buildings)
        severe = sum(1 for b in z_buildings if b.damage_category == "RED")
        moderate = sum(1 for b in z_buildings if b.damage_category == "ORANGE")
        minor = sum(1 for b in z_buildings if b.damage_category == "YELLOW")
        undamaged = sum(1 for b in z_buildings if b.damage_category == "GREEN")

        if total == 0:
            ratio = 0.0
            level = "LOW"
        else:
            weighted = (severe * 1.0 + moderate * 0.65 + minor * 0.25) / total
            ratio = round(weighted, 3)
            if severe >= 3 or ratio >= 0.55:
                level = "CRITICAL"
            elif severe >= 1 or ratio >= 0.35:
                level = "HIGH"
            elif ratio >= 0.18:
                level = "MEDIUM"
            else:
                level = "LOW"

        summary_text = (
            f"{z_name}: {total} structures detected ({severe} severe, {moderate} moderate, "
            f"{minor} minor, {undamaged} undamaged). Preliminary {disaster_type} priority: {level}. "
            "Requires human analyst verification before operational decisions."
        )
        zones.append(
            ZoneSummary(
                zone_code=z_code,
                name=z_name,
                priority_level=level,
                color=ZONE_COLORS[level],
                building_count=total,
                severe_count=severe,
                moderate_count=moderate,
                minor_count=minor,
                undamaged_count=undamaged,
                damage_ratio=ratio,
                center_x_pct=cx_pct,
                center_y_pct=cy_pct,
                radius_pct=22.0,
                summary=summary_text,
            )
        )

    return classified, zones
