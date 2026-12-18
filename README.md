# AI-Powered Disaster Damage Detection and Assessment System Using Satellite Imagery

A full-stack web application for analyzing pre-disaster and post-disaster satellite imagery, detecting buildings, classifying damage severity (GREEN / YELLOW / ORANGE / RED), highlighting spatial priority zones on an interactive map, and generating downloadable PDF assessment reports.

> **Important Notice:** All AI detections, damage classifications, and priority zones are **preliminary estimates requiring human verification**. They must **not** be treated as verified rescue instructions.

---

## Supported Disasters
1. **Earthquakes**
2. **Floods**
3. **Tsunamis**
4. **Wildfires**

---

## Project Folder Structure

```text
disaster-damage-detection/
├── backend/                  # Python FastAPI REST API + AI/CV pipeline + SQLite DB
│   ├── app/
│   │   ├── main.py           # FastAPI entry point & static file mounting
│   │   ├── config.py         # Paths, file limits, supported disasters
│   │   ├── routes/           # API endpoints (/api/health, /api/dashboard, /api/assessments...)
│   │   ├── models/           # SQLAlchemy database tables & Pydantic schemas
│   │   ├── services/         # Image validation, assessment pipeline, PDF report generator
│   │   ├── ai/               # OpenCV building detector, change analyzer, demo generator
│   │   └── database/         # SQLite engine & session setup
│   ├── venv/                 # Python virtual environment
│   └── requirements.txt      # Backend Python dependencies
├── frontend/                 # React + TypeScript + Tailwind CSS + Recharts + Leaflet
│   ├── src/
│   │   ├── components/       # Sidebar, DisclaimerBanner
│   │   ├── pages/            # All 10 application pages
│   │   ├── services/         # Axios API client
│   │   ├── types/            # TypeScript interfaces
│   │   └── App.tsx           # Main application shell
│   └── package.json          # Frontend Node dependencies
├── uploads/                  # Uploaded & processed satellite images
├── reports/                  # Generated PDF assessment reports
├── tests/                    # Automated backend pytest suite
├── .gitignore
└── README.md
```

---

## How to Run on Windows 11 (Beginner Guide)

You need **two** Command Prompt or PowerShell windows open at the same time: one for the **Backend** and one for the **Frontend**.

### 1. Start the Backend (Terminal 1)

```powershell
cd "c:\Users\acer\project 2\disaster-damage-detection\backend"
.\venv\Scripts\Activate.ps1
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

You should see: `Uvicorn running on http://127.0.0.1:8000`.
You can test the API docs in your browser at: `http://127.0.0.1:8000/docs`.

### 2. Start the Frontend (Terminal 2)

```powershell
cd "c:\Users\acer\project 2\disaster-damage-detection\frontend"
npm run dev
```

You should see: `Local: http://localhost:5173/`.
Open **http://localhost:5173** in your browser!

### 3. How to Stop the Application

Click inside each terminal window and press **`Ctrl + C`**. If asked `Terminate batch job (Y/N)?`, press **`Y`** and **`Enter`**.

---

## Running Automated Backend Tests

```powershell
cd "c:\Users\acer\project 2\disaster-damage-detection"
.\backend\venv\Scripts\python.exe -m pytest tests\test_backend.py -v
```

---

## Demonstration Mode & AI Pipeline

- **OpenCV Computer Vision Pipeline:** By default, the backend uses OpenCV morphological/contour structure detection, LAB brightness normalization, structural edge correlation (alignment check), and change-intensity scoring.
- **Optional Custom YOLO Weights:** If you train or obtain aerial building-detection weights, place them at `backend/weights/building_yolo.pt` (and install `ultralytics`).
- **Demonstration Mode:** If you do not have real satellite images handy, click **Try Demo Mode** on the Dashboard or **Demo: Earthquake / Flood / Tsunami / Wildfire** on the **New Assessment** page. Demonstration results are clearly labelled.

---

## Troubleshooting Common Errors on Windows 11

1. **`.\venv\Scripts\Activate.ps1 cannot be loaded because running scripts is disabled`**:
   Run this once in PowerShell:
   ```powershell
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   ```
   Or run uvicorn directly without activating:
   ```powershell
   .\venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
   ```
2. **`npm` is not recognized**:
   Close and reopen your terminal after installing Node.js LTS so Windows picks up the updated `PATH`.
3. **Frontend shows empty data or network error**:
   Make sure the Backend (Terminal 1) is running on port `8000` before using the Frontend on port `5173`.
4. **Port `8000` or `5173` already in use**:
   Stop any previous server with `Ctrl + C`, or check what is using the port with `netstat -ano | findstr :8000`.
