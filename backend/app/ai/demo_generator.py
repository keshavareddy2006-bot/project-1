from pathlib import Path
from typing import Tuple
import cv2
import numpy as np


def generate_demo_satellite_pair(
    disaster_type: str, pre_path: Path, post_path: Path, width: int = 800, height: int = 560
) -> Tuple[Path, Path]:
    """
    Generate a clearly synthetic pre-disaster and post-disaster aerial/satellite image pair
    for demonstration mode when real satellite imagery is unavailable.
    """
    rng = np.random.default_rng(seed=abs(hash(disaster_type)) % (2**31))

    # Base terrain (subtle green-brown satellite ground)
    pre = np.zeros((height, width, 3), dtype=np.uint8)
    pre[:, :] = (62, 84, 58)  # BGR muted olive/grassland

    # Add subtle ground texture
    noise = rng.integers(-10, 11, size=(height, width, 3), dtype=np.int16)
    pre = np.clip(pre.astype(np.int16) + noise, 0, 255).astype(np.uint8)

    # Draw road grid
    road_color = (95, 95, 100)
    for rx in (190, 400, 610):
        cv2.rectangle(pre, (rx - 10, 0), (rx + 10, height), road_color, -1)
    for ry in (150, 280, 420):
        cv2.rectangle(pre, (0, ry - 9), (width, ry + 9), road_color, -1)

    # Draw distinct rectangular buildings across 4 sectors
    roof_palette = [
        (170, 175, 185),  # concrete gray
        (130, 145, 195),  # terracotta
        (195, 200, 205),  # light roof
        (140, 160, 175),  # slate
    ]
    building_rects = [
        # NW (ZONE-A)
        (40, 35, 58, 42), (118, 42, 48, 38), (45, 95, 62, 36), (225, 32, 55, 44),
        (305, 40, 64, 38), (228, 92, 52, 40), (310, 95, 56, 36),
        (42, 182, 58, 40), (120, 185, 52, 42), (225, 180, 60, 44), (308, 186, 54, 38),
        # NE (ZONE-B)
        (435, 35, 62, 44), (520, 40, 54, 38), (438, 95, 56, 38), (522, 92, 58, 42),
        (640, 38, 60, 40), (718, 44, 52, 38), (642, 95, 58, 38), (715, 96, 55, 40),
        (436, 184, 60, 42), (522, 182, 54, 40), (642, 186, 62, 40), (718, 184, 52, 42),
        # SW (ZONE-C)
        (42, 310, 58, 44), (118, 314, 52, 40), (226, 310, 62, 42), (308, 315, 55, 38),
        (45, 450, 60, 44), (122, 452, 54, 42), (228, 448, 60, 44), (308, 454, 54, 40),
        # SE (ZONE-D)
        (438, 312, 60, 44), (522, 315, 54, 40), (642, 310, 62, 44), (718, 314, 52, 42),
        (438, 450, 62, 44), (524, 452, 56, 42), (642, 448, 60, 44), (718, 452, 54, 42),
    ]

    for idx, (bx, by, bw, bh) in enumerate(building_rects):
        # Shadow
        cv2.rectangle(pre, (bx + 4, by + 4), (bx + bw + 4, by + bh + 4), (35, 48, 35), -1)
        color = roof_palette[idx % len(roof_palette)]
        cv2.rectangle(pre, (bx, by), (bx + bw, by + bh), color, -1)
        cv2.rectangle(pre, (bx, by), (bx + bw, by + bh), (75, 80, 85), 1)

    post = pre.copy()

    # Apply realistic disaster-specific visual changes in targeted zones
    if disaster_type == "Earthquake":
        # Heavy structural collapse in SE & NE, moderate in SW
        for idx, (bx, by, bw, bh) in enumerate(building_rects):
            if bx > 410 and by > 280:  # SE: Severe collapse/rubble
                cv2.rectangle(post, (bx - 4, by - 4), (bx + bw + 6, by + bh + 6), (85, 88, 95), -1)
                for _ in range(18):
                    rx = int(rng.integers(bx, bx + bw))
                    ry = int(rng.integers(by, by + bh))
                    cv2.circle(post, (rx, ry), int(rng.integers(2, 6)), (45, 45, 52), -1)
            elif bx > 410 and by < 280 and idx % 2 == 0:  # NE: Moderate cracks/debris
                cv2.line(post, (bx, by), (bx + bw, by + bh), (40, 42, 48), 3)
                cv2.rectangle(post, (bx + 6, by + 6), (bx + bw - 6, by + bh - 6), (110, 105, 102), -1)
            elif bx < 400 and by > 280 and idx % 3 == 0:  # SW: Minor roof shift
                cv2.line(post, (bx, by + bh // 2), (bx + bw, by + bh // 2), (55, 55, 60), 2)

    elif disaster_type == "Flood":
        # Murky floodwater inundating SW and SE sectors
        water_overlay = post.copy()
        cv2.rectangle(water_overlay, (0, 275), (width, height), (115, 95, 62), -1)
        cv2.rectangle(water_overlay, (400, 150), (width, 280), (110, 92, 65), -1)
        post = cv2.addWeighted(post, 0.35, water_overlay, 0.65, 0)

    elif disaster_type == "Tsunami":
        # Coastal surge hitting East half (NE & SE) + debris
        surge = post.copy()
        cv2.rectangle(surge, (395, 0), (width, height), (125, 105, 72), -1)
        post = cv2.addWeighted(post, 0.30, surge, 0.70, 0)
        for _ in range(120):
            dx = int(rng.integers(410, width - 10))
            dy = int(rng.integers(10, height - 10))
            cv2.line(post, (dx, dy), (dx + 12, dy + 5), (60, 70, 80), 2)

    elif disaster_type == "Wildfire":
        # Charred burn scar in NW and NE sectors
        burn = post.copy()
        cv2.circle(burn, (220, 130), 175, (28, 30, 36), -1)
        cv2.circle(burn, (560, 150), 160, (32, 34, 42), -1)
        post = cv2.addWeighted(post, 0.25, burn, 0.75, 0)
        # Ember/ash spots
        for _ in range(70):
            fx = int(rng.integers(60, 720))
            fy = int(rng.integers(20, 260))
            cv2.circle(post, (fx, fy), 3, (35, 85, 210), -1)

    cv2.imwrite(str(pre_path), pre)
    cv2.imwrite(str(post_path), post)
    return pre_path, post_path
