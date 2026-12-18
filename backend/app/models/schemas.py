from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict


class ImageValidationResult(BaseModel):
    valid: bool
    filename: str
    width: int = 0
    height: int = 0
    format: str = ""
    size_bytes: int = 0
    channels: int = 0
    error: Optional[str] = None


class DetectedBuildingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    building_code: str
    bbox_x: int
    bbox_y: int
    bbox_w: int
    bbox_h: int
    confidence: float
    change_score: float
    damage_category: str
    damage_label: str
    zone_code: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None


class PriorityZoneOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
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


class AssessmentSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    disaster_type: str
    location_name: str
    is_demo: bool
    ai_mode: str
    status: str
    created_at: datetime
    total_buildings: int
    undamaged_count: int
    minor_damage_count: int
    moderate_damage_count: int
    severe_damage_count: int
    affected_percentage: float
    critical_zones_count: int
    alignment_passed: bool
    alignment_score: float
    has_geo_coords: bool
    report_url: Optional[str] = None


class AssessmentDetailOut(AssessmentSummaryOut):
    pre_image_url: str
    post_image_url: str
    comparison_image_url: Optional[str] = None
    detected_image_url: Optional[str] = None
    damage_overlay_image_url: Optional[str] = None
    pre_image_meta: Dict[str, Any] = {}
    post_image_meta: Dict[str, Any] = {}
    alignment_notes: str = ""
    mean_change_score: float = 0.0
    notes: str = ""
    buildings: List[DetectedBuildingOut] = []
    zones: List[PriorityZoneOut] = []


class DashboardStatsOut(BaseModel):
    total_analyzed_areas: int
    total_detected_buildings: int
    undamaged_buildings: int
    minor_damaged_buildings: int
    moderately_damaged_buildings: int
    severely_damaged_buildings: int
    critical_priority_zones: int
    recent_assessments: List[AssessmentSummaryOut]
    disaster_type_breakdown: List[Dict[str, Any]]
    severity_breakdown: List[Dict[str, Any]]


class DemoAssessmentRequest(BaseModel):
    disaster_type: str
    title: Optional[str] = None
