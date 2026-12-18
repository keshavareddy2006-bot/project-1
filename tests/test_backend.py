import io
import sys
from pathlib import Path
import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient

# Add backend/ to sys.path so `app.*` imports resolve cleanly
BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402
from app.database.db import init_db  # noqa: E402


@pytest.fixture(scope="module")
def client():
    init_db()
    with TestClient(app) as c:
        yield c


def _make_png_bytes(width: int = 400, height: int = 300, draw_buildings: bool = True, damaged: bool = False) -> bytes:
    img = np.full((height, width, 3), (65, 85, 60), dtype=np.uint8)
    if draw_buildings:
        cv2.rectangle(img, (40, 40), (110, 95), (185, 190, 195), -1)
        cv2.rectangle(img, (160, 40), (230, 95), (175, 165, 190), -1)
        cv2.rectangle(img, (40, 160), (110, 215), (190, 195, 200), -1)
        cv2.rectangle(img, (260, 160), (340, 220), (180, 185, 190), -1)
    if damaged:
        # Heavy visual disruption on two buildings
        cv2.rectangle(img, (255, 155), (345, 225), (30, 30, 35), -1)
        cv2.line(img, (40, 40), (110, 95), (25, 25, 30), 4)
    ok, buf = cv2.imencode(".png", img)
    assert ok
    return buf.tobytes()


def test_health_endpoint(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert "Earthquake" in data["supported_disasters"]


def test_image_validation_valid_and_invalid(client: TestClient):
    # Valid PNG
    valid_bytes = _make_png_bytes(320, 240)
    res = client.post(
        "/api/images/validate",
        files={"file": ("sample.png", io.BytesIO(valid_bytes), "image/png")},
    )
    assert res.status_code == 200
    assert res.json()["valid"] is True
    assert res.json()["width"] == 320

    # Invalid extension
    res_bad_ext = client.post(
        "/api/images/validate",
        files={"file": ("notes.txt", io.BytesIO(b"hello"), "text/plain")},
    )
    assert res_bad_ext.status_code == 200
    assert res_bad_ext.json()["valid"] is False
    assert "Unsupported file type" in res_bad_ext.json()["error"]

    # Too small image
    tiny_bytes = _make_png_bytes(64, 64)
    res_tiny = client.post(
        "/api/images/validate",
        files={"file": ("tiny.png", io.BytesIO(tiny_bytes), "image/png")},
    )
    assert res_tiny.status_code == 200
    assert res_tiny.json()["valid"] is False
    assert "too small" in res_tiny.json()["error"]


def test_demo_assessment_and_report_and_delete(client: TestClient):
    res = client.post("/api/assessments/demo", json={"disaster_type": "Earthquake"})
    assert res.status_code == 200
    data = res.json()
    assert data["is_demo"] is True
    assert data["disaster_type"] == "Earthquake"
    assert data["alignment_passed"] is True
    assert data["total_buildings"] > 0
    assert len(data["zones"]) == 4

    aid = data["id"]

    # Download PDF report
    pdf_res = client.get(f"/api/assessments/{aid}/report")
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert pdf_res.content[:4] == b"%PDF"

    # Dashboard includes this assessment
    dash_res = client.get("/api/dashboard")
    assert dash_res.status_code == 200
    assert dash_res.json()["total_analyzed_areas"] >= 1

    # Delete assessment
    del_res = client.delete(f"/api/assessments/{aid}")
    assert del_res.status_code == 200
    assert del_res.json()["deleted"] is True

    get_after = client.get(f"/api/assessments/{aid}")
    assert get_after.status_code == 404


def test_upload_analyze_and_alignment_guard(client: TestClient):
    pre_bytes = _make_png_bytes(400, 300, draw_buildings=True, damaged=False)
    post_bytes = _make_png_bytes(400, 300, draw_buildings=True, damaged=True)

    res = client.post(
        "/api/assessments/analyze",
        data={
            "title": "Pytest Flood Check",
            "disaster_type": "Flood",
            "location_name": "Test Basin",
        },
        files={
            "pre_image": ("pre.png", io.BytesIO(pre_bytes), "image/png"),
            "post_image": ("post.png", io.BytesIO(post_bytes), "image/png"),
        },
    )
    assert res.status_code == 200
    detail = res.json()
    assert detail["alignment_passed"] is True
    assert detail["total_buildings"] >= 1
    aid1 = detail["id"]

    # Mismatched aspect ratio should fail alignment and NOT classify damage
    mismatched_post = _make_png_bytes(600, 150, draw_buildings=True, damaged=True)
    res_mis = client.post(
        "/api/assessments/analyze",
        data={
            "title": "Mismatched Aspect Test",
            "disaster_type": "Earthquake",
            "location_name": "Test Area",
        },
        files={
            "pre_image": ("pre.png", io.BytesIO(pre_bytes), "image/png"),
            "post_image": ("post.png", io.BytesIO(mismatched_post), "image/png"),
        },
    )
    assert res_mis.status_code == 200
    mis_detail = res_mis.json()
    assert mis_detail["alignment_passed"] is False
    assert mis_detail["total_buildings"] == 0
    aid2 = mis_detail["id"]

    # Cleanup
    client.delete(f"/api/assessments/{aid1}")
    client.delete(f"/api/assessments/{aid2}")
