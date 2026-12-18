import os
from pathlib import Path

# Root of disaster-damage-detection/
PROJECT_ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = PROJECT_ROOT / "backend"

# Load local .env if present (never hardcode keys in source files)
_env_file = BACKEND_DIR / ".env"
if _env_file.exists():
    for _line in _env_file.read_text(encoding="utf-8").splitlines():
        _line = _line.strip()
        if _line and not _line.startswith("#") and "=" in _line:
            _k, _v = _line.split("=", 1)
            os.environ.setdefault(_k.strip(), _v.strip())

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
API_KEY = os.getenv("API_KEY", "")
UPLOADS_DIR = PROJECT_ROOT / "uploads"
REPORTS_DIR = PROJECT_ROOT / "reports"
SAMPLES_DIR = UPLOADS_DIR / "samples"
WEIGHTS_DIR = BACKEND_DIR / "weights"
DATABASE_PATH = BACKEND_DIR / "disaster_assessment.db"
DATABASE_URL = f"sqlite:///{DATABASE_PATH.as_posix()}"

# Ensure directories exist
for _dir in (UPLOADS_DIR, REPORTS_DIR, SAMPLES_DIR, WEIGHTS_DIR):
    _dir.mkdir(parents=True, exist_ok=True)

ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg"}
ALLOWED_MIME_TYPES = {"image/png", "image/jpeg", "image/jpg"}
MAX_IMAGE_SIZE_MB = 15
MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024
MIN_IMAGE_DIMENSION = 128

SUPPORTED_DISASTERS = ["Earthquake", "Flood", "Tsunami", "Wildfire"]

# Optional custom YOLO weights for aerial building detection
YOLO_WEIGHTS_PATH = WEIGHTS_DIR / "building_yolo.pt"
