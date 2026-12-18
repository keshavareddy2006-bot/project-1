from dataclasses import dataclass
from typing import List, Tuple
import cv2
import numpy as np

from app.config import YOLO_WEIGHTS_PATH


@dataclass
class BuildingBox:
    building_code: str
    x: int
    y: int
    w: int
    h: int
    confidence: float


def _nms_boxes(boxes: List[Tuple[int, int, int, int, float]], iou_thresh: float = 0.35) -> List[Tuple[int, int, int, int, float]]:
    """Apply Non-Maximum Suppression to remove overlapping bounding boxes."""
    if not boxes:
        return []
    arr = np.array(boxes, dtype=np.float32)
    x1 = arr[:, 0]
    y1 = arr[:, 1]
    x2 = arr[:, 0] + arr[:, 2]
    y2 = arr[:, 1] + arr[:, 3]
    scores = arr[:, 4]
    areas = (x2 - x1) * (y2 - y1)
    order = scores.argsort()[::-1]

    keep = []
    while order.size > 0:
        i = int(order[0])
        keep.append(boxes[i])
        xx1 = np.maximum(x1[i], x1[order[1:]])
        yy1 = np.maximum(y1[i], y1[order[1:]])
        xx2 = np.minimum(x2[i], x2[order[1:]])
        yy2 = np.minimum(y2[i], y2[order[1:]])

        inter_w = np.maximum(0.0, xx2 - xx1)
        inter_h = np.maximum(0.0, yy2 - yy1)
        inter = inter_w * inter_h
        iou = inter / (areas[i] + areas[order[1:]] - inter + 1e-6)
        inds = np.where(iou <= iou_thresh)[0]
        order = order[inds + 1]
    return keep


def detect_buildings(pre_img: np.ndarray, is_demo: bool = False) -> Tuple[List[BuildingBox], str]:
    """
    Detect individual buildings in the pre-disaster satellite image.
    Uses custom YOLO weights if available; otherwise uses OpenCV morphological & contour
    structure detection and clearly labels the execution mode.
    """
    if YOLO_WEIGHTS_PATH.exists():
        try:
            from ultralytics import YOLO  # type: ignore

            model = YOLO(str(YOLO_WEIGHTS_PATH))
            results = model.predict(pre_img, conf=0.25, verbose=False)
            raw_boxes = []
            for r in results:
                for b in r.boxes:
                    x1, y1, x2, y2 = [int(v) for v in b.xyxy[0].tolist()]
                    conf = float(b.conf[0].item())
                    raw_boxes.append((x1, y1, max(1, x2 - x1), max(1, y2 - y1), round(conf, 3)))
            filtered = _nms_boxes(raw_boxes)
            buildings = [
                BuildingBox(f"BLD-{idx:03d}", x, y, w, h, conf)
                for idx, (x, y, w, h, conf) in enumerate(filtered, start=1)
            ]
            mode_label = "YOLOv8 Aerial Building Detection (Custom Weights)"
            if buildings:
                return buildings, mode_label
        except Exception:
            pass

    # OpenCV Computer Vision structure detector (works without external weights)
    h_img, w_img = pre_img.shape[:2]
    img_area = h_img * w_img
    min_area = max(180, int(img_area * 0.00045))
    max_area = int(img_area * 0.06)

    # Smooth terrain while preserving rooftop edges
    filtered = cv2.bilateralFilter(pre_img, d=7, sigmaColor=50, sigmaSpace=50)
    gray = cv2.cvtColor(filtered, cv2.COLOR_BGR2GRAY)

    # Combine adaptive threshold + Canny edges + saturation contrast
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(gray)

    edges = cv2.Canny(enhanced, 55, 150)
    thresh = cv2.adaptiveThreshold(
        enhanced, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 21, -4
    )

    # Remove green vegetation regions so trees/parks are less likely to be counted as roofs
    hsv = cv2.cvtColor(filtered, cv2.COLOR_BGR2HSV)
    green_mask = cv2.inRange(hsv, (32, 35, 25), (90, 255, 220))
    non_veg = cv2.bitwise_not(green_mask)

    combined = cv2.bitwise_and(thresh, non_veg)
    combined = cv2.bitwise_or(combined, edges)

    kernel_close = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5))
    kernel_open = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
    morphed = cv2.morphologyEx(combined, cv2.MORPH_CLOSE, kernel_close, iterations=2)
    morphed = cv2.morphologyEx(morphed, cv2.MORPH_OPEN, kernel_open, iterations=1)

    contours, _ = cv2.findContours(morphed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    candidates: List[Tuple[int, int, int, int, float]] = []
    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area < min_area or area > max_area:
            continue

        x, y, w, h = cv2.boundingRect(cnt)
        if w < 12 or h < 12:
            continue

        aspect = max(w, h) / max(min(w, h), 1)
        if aspect > 4.2:
            continue

        rect_area = w * h
        rectangularity = area / max(rect_area, 1)
        if rectangularity < 0.48:
            continue

        hull = cv2.convexHull(cnt)
        solidity = area / max(cv2.contourArea(hull), 1.0)
        if solidity < 0.58:
            continue

        # Confidence reflects geometric regularity of rooftop contour
        conf = min(0.96, max(0.52, 0.45 * rectangularity + 0.45 * solidity + 0.08))
        candidates.append((x, y, w, h, round(float(conf), 3)))

    kept = _nms_boxes(candidates, iou_thresh=0.30)
    # Sort top-to-bottom, left-to-right for deterministic building IDs
    kept.sort(key=lambda b: (b[1] // 40, b[0]))
    kept = kept[:80]

    buildings = [
        BuildingBox(f"BLD-{idx:03d}", x, y, w, h, conf)
        for idx, (x, y, w, h, conf) in enumerate(kept, start=1)
    ]

    if is_demo:
        mode_label = "Demonstration Mode (Synthetic Satellite Imagery + OpenCV Structure Detector)"
    else:
        mode_label = "OpenCV Computer Vision Structure Detector (No aerial YOLO weights loaded)"

    return buildings, mode_label
