from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.database.db import Base


def utc_now():
    return datetime.now(timezone.utc)


class Assessment(Base):
    __tablename__ = "assessments"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    disaster_type = Column(String(50), nullable=False)
    location_name = Column(String(200), default="Unspecified Area")
    is_demo = Column(Boolean, default=False)
    ai_mode = Column(String(120), default="OpenCV Computer Vision + Change Analysis")
    status = Column(String(50), default="completed")
    created_at = Column(DateTime(timezone=True), default=utc_now)

    pre_image_path = Column(String(500), nullable=False)
    post_image_path = Column(String(500), nullable=False)
    comparison_image_path = Column(String(500), nullable=True)
    detected_image_path = Column(String(500), nullable=True)
    damage_overlay_image_path = Column(String(500), nullable=True)

    pre_image_meta = Column(JSON, default=dict)
    post_image_meta = Column(JSON, default=dict)

    alignment_score = Column(Float, default=0.0)
    alignment_passed = Column(Boolean, default=False)
    alignment_notes = Column(Text, default="")
    mean_change_score = Column(Float, default=0.0)

    total_buildings = Column(Integer, default=0)
    undamaged_count = Column(Integer, default=0)
    minor_damage_count = Column(Integer, default=0)
    moderate_damage_count = Column(Integer, default=0)
    severe_damage_count = Column(Integer, default=0)
    affected_percentage = Column(Float, default=0.0)
    critical_zones_count = Column(Integer, default=0)

    has_geo_coords = Column(Boolean, default=False)
    report_path = Column(String(500), nullable=True)
    notes = Column(Text, default="")

    buildings = relationship(
        "DetectedBuilding",
        back_populates="assessment",
        cascade="all, delete-orphan",
    )
    zones = relationship(
        "PriorityZone",
        back_populates="assessment",
        cascade="all, delete-orphan",
    )


class DetectedBuilding(Base):
    __tablename__ = "detected_buildings"

    id = Column(Integer, primary_key=True, index=True)
    assessment_id = Column(Integer, ForeignKey("assessments.id", ondelete="CASCADE"), nullable=False)
    building_code = Column(String(32), nullable=False)

    bbox_x = Column(Integer, nullable=False)
    bbox_y = Column(Integer, nullable=False)
    bbox_w = Column(Integer, nullable=False)
    bbox_h = Column(Integer, nullable=False)

    confidence = Column(Float, nullable=False)
    change_score = Column(Float, nullable=False)
    damage_category = Column(String(16), nullable=False)  # GREEN, YELLOW, ORANGE, RED
    damage_label = Column(String(64), nullable=False)
    zone_code = Column(String(32), nullable=True)

    lat = Column(Float, nullable=True)
    lng = Column(Float, nullable=True)

    assessment = relationship("Assessment", back_populates="buildings")


class PriorityZone(Base):
    __tablename__ = "priority_zones"

    id = Column(Integer, primary_key=True, index=True)
    assessment_id = Column(Integer, ForeignKey("assessments.id", ondelete="CASCADE"), nullable=False)
    zone_code = Column(String(32), nullable=False)
    name = Column(String(120), nullable=False)
    priority_level = Column(String(20), nullable=False)  # LOW, MEDIUM, HIGH, CRITICAL
    color = Column(String(20), nullable=False)

    building_count = Column(Integer, default=0)
    severe_count = Column(Integer, default=0)
    moderate_count = Column(Integer, default=0)
    minor_count = Column(Integer, default=0)
    undamaged_count = Column(Integer, default=0)
    damage_ratio = Column(Float, default=0.0)

    center_x_pct = Column(Float, default=50.0)
    center_y_pct = Column(Float, default=50.0)
    radius_pct = Column(Float, default=20.0)
    summary = Column(Text, default="")

    assessment = relationship("Assessment", back_populates="zones")
