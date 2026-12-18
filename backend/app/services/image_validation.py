from pathlib import Path
from typing import Tuple
import cv2
import numpy as np
from PIL import Image, UnidentifiedImageError

from app.config import ALLOWED_EXTENSIONS, MAX_IMAGE_SIZE_BYTES, MIN_IMAGE_DIMENSION
from app.models.schemas import ImageValidationResult


def validate_image_file(file_path: Path, original_filename: str) -> ImageValidationResult:
    """Validate an uploaded image file for extension, size, integrity, and minimum dimensions."""
    ext = Path(original_filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        return ImageValidationResult(
            valid=False,
            filename=original_filename,
            error=f"Unsupported file type '{ext}'. Allowed formats: PNG, JPG, JPEG.",
        )

    if not file_path.exists():
        return ImageValidationResult(
            valid=False,
            filename=original_filename,
            error="Uploaded file could not be found on disk.",
        )

    size_bytes = file_path.stat().st_size
    if size_bytes == 0:
        return ImageValidationResult(
            valid=False,
            filename=original_filename,
            size_bytes=0,
            error="Uploaded file is empty (0 bytes).",
        )

    if size_bytes > MAX_IMAGE_SIZE_BYTES:
        return ImageValidationResult(
            valid=False,
            filename=original_filename,
            size_bytes=size_bytes,
            error=f"File size ({size_bytes / (1024 * 1024):.2f} MB) exceeds the 15 MB limit.",
        )

    try:
        with Image.open(file_path) as img:
            img.verify()
        with Image.open(file_path) as img:
            width, height = img.size
            fmt = img.format or ext.lstrip(".").upper()
            mode = img.mode
    except (UnidentifiedImageError, OSError, Exception) as exc:
        return ImageValidationResult(
            valid=False,
            filename=original_filename,
            size_bytes=size_bytes,
            error=f"Invalid or corrupted image file: {exc}",
        )

    if width < MIN_IMAGE_DIMENSION or height < MIN_IMAGE_DIMENSION:
        return ImageValidationResult(
            valid=False,
            filename=original_filename,
            width=width,
            height=height,
            format=fmt,
            size_bytes=size_bytes,
            error=f"Image dimensions ({width}x{height}) are too small. Minimum is {MIN_IMAGE_DIMENSION}x{MIN_IMAGE_DIMENSION} pixels.",
        )

    channels = len(mode) if mode in ("RGB", "RGBA", "L") else 3
    return ImageValidationResult(
        valid=True,
        filename=original_filename,
        width=width,
        height=height,
        format=fmt,
        size_bytes=size_bytes,
        channels=channels,
    )


def load_and_normalize_pair(
    pre_path: Path, post_path: Path, max_width: int = 960
) -> Tuple[np.ndarray, np.ndarray]:
    """Load pre and post images as BGR numpy arrays and resize them to a common normalized size."""
    pre_img = cv2.imread(str(pre_path), cv2.IMREAD_COLOR)
    post_img = cv2.imread(str(post_path), cv2.IMREAD_COLOR)

    if pre_img is None or post_img is None:
        raise ValueError("Failed to decode one or both satellite images with OpenCV.")

    h, w = pre_img.shape[:2]
    if w > max_width:
        scale = max_width / float(w)
        new_w = max_width
        new_h = max(int(h * scale), 1)
        pre_img = cv2.resize(pre_img, (new_w, new_h), interpolation=cv2.INTER_AREA)

    target_h, target_w = pre_img.shape[:2]
    if post_img.shape[:2] != (target_h, target_w):
        post_img = cv2.resize(post_img, (target_w, target_h), interpolation=cv2.INTER_AREA)

    return pre_img, post_img


def check_image_alignment(
    pre_img: np.ndarray,
    post_img: np.ndarray,
    pre_dims: Tuple[int, int],
    post_dims: Tuple[int, int],
) -> Tuple[bool, float, str]:
    """
    Verify that pre-disaster and post-disaster images cover a compatible scene.
    Checks aspect ratio compatibility and structural edge correlation.
    """
    pre_w, pre_h = pre_dims
    post_w, post_h = post_dims
    ar_pre = pre_w / max(pre_h, 1)
    ar_post = post_w / max(post_h, 1)
    ar_diff = abs(ar_pre - ar_post) / max(ar_pre, ar_post, 1e-6)

    if ar_diff > 0.25:
        return (
            False,
            0.0,
            f"Aspect ratio mismatch ({ar_pre:.2f} vs {ar_post:.2f}). Images likely show different areas or crops; damage classification was withheld.",
        )

    pre_gray = cv2.cvtColor(pre_img, cv2.COLOR_BGR2GRAY)
    post_gray = cv2.cvtColor(post_img, cv2.COLOR_BGR2GRAY)

    # Edge-based structural correlation (robust to lighting/disaster color changes)
    pre_edges = cv2.Canny(cv2.GaussianBlur(pre_gray, (5, 5), 0), 40, 120).astype(np.float32)
    post_edges = cv2.Canny(cv2.GaussianBlur(post_gray, (5, 5), 0), 40, 120).astype(np.float32)

    # Dilate slightly to tolerate minor 1-2px sensor jitter
    kernel = np.ones((3, 3), np.uint8)
    pre_d = cv2.dilate(pre_edges, kernel)
    post_d = cv2.dilate(post_edges, kernel)

    norm_pre = np.linalg.norm(pre_d)
    norm_post = np.linalg.norm(post_d)
    if norm_pre < 1e-5 or norm_post < 1e-5:
        return (
            False,
            0.0,
            "Insufficient structural detail in one or both images to verify scene alignment.",
        )

    edge_cosine = float(np.sum(pre_d * post_d) / (norm_pre * norm_post))

    # Also compute coarse luminance correlation
    pre_small = cv2.resize(pre_gray, (64, 64)).astype(np.float32)
    post_small = cv2.resize(post_gray, (64, 64)).astype(np.float32)
    pre_small -= pre_small.mean()
    post_small -= post_small.mean()
    denom = float(np.linalg.norm(pre_small) * np.linalg.norm(post_small))
    luma_corr = float(np.sum(pre_small * post_small) / denom) if denom > 1e-5 else 0.0

    alignment_score = round(max(0.0, min(1.0, 0.65 * edge_cosine + 0.35 * max(0.0, luma_corr))), 3)

    if alignment_score < 0.14:
        return (
            False,
            alignment_score,
            f"Alignment score ({alignment_score:.2f}) is below threshold (0.14). Images appear unaligned or from different locations; differences are not classified as disaster damage.",
        )

    return (
        True,
        alignment_score,
        f"Image pair passed dimension, aspect-ratio, and structural alignment checks (score: {alignment_score:.2f}).",
    )
