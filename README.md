# 🎓 ML-Based Attendance System — Full Implementation

> RetinaFace + ArcFace + SVM · FastAPI · Node.js/Express · Next.js · MongoDB

---

## 📁 Project Structure

```
ml-attendance/
├── ml_service/                  # Python ML Service (FastAPI)
│   ├── main.py                  # API: /predict, /train, /metrics, /health
│   ├── requirements.txtclear
│   ├── models/                  # Auto-created after training
│   │   ├── svm_model.pkl
│   │   ├── label_encoder.pkl
│   │   ├── metrics.json
│   │   └── confusion_matrix.png
│   └── utils/
│       ├── augment.py           # Data augmentation (flip, rotate, brightness)
│       ├── embeddings.py        # RetinaFace + ArcFace 512-d embeddings
│       └── train.py             # SVM training, cross-val, evaluation
│
├── backend/                     # Node.js Express Backend
│   ├── server.js
│   ├── .env.example
│   ├── models/
│   │   ├── Student.js           # Mongoose schema
│   │   └── Attendance.js        # Mongoose schema
│   ├── routes/
│   │   ├── students.js          # CRUD /api/students
│   │   ├── attendance.js        # CRUD /api/attendance
│   │   └── predict.js           # Bridge to ML service
│   └── package.json
│
├── frontend/                    # Next.js + Tailwind Frontend
│   ├── pages/
│   │   ├── index.js             # Dashboard with charts
│   │   ├── upload.js            # Photo upload + face detection
│   │   ├── students.js          # Manage students
│   │   └── history.js           # Session history
│   ├── components/
│   │   ├── Layout.js            # Sidebar nav
│   │   ├── FaceBox.js           # Canvas bounding boxes
│   │   └── AttendanceTable.js   # Results table
│   └── package.json
│
├── scripts/
│   ├── collect_data.py          # Webcam capture helper
│   └── run_pipeline.py          # One-shot: augment + embed + train
│
└── data/                        # You create this
    ├── raw/<StudentName>/*.jpg  # 2-5 images per student
    ├── augmented/               # Auto-generated
    └── embeddings.pkl           # Auto-generated
```

---

## Phase 1 — ML Foundation (Weeks 1-2)

### Step 1: Collect Dataset
```bash
# Webcam capture (press SPACE to capture, Q to quit)
python scripts/collect_data.py --name "Alice" --count 5
python scripts/collect_data.py --name "Bob" --count 5

# Or manually place images:
# data/raw/Alice/img_001.jpg
# data/raw/Bob/img_001.jpg
```

### Step 2: Run Full ML Pipeline
```bash
pip install -r ml_service/requirements.txt

python scripts/run_pipeline.py --all
# Or step by step:
python scripts/run_pipeline.py --augment   # ~50 images/student
python scripts/run~_pipeline.py --embed     # 512-d ArcFace embeddings
python scripts/run_pipeline.py --train     # SVM + metrics + confusion matrix
```

Expected output:
```
Accuracy  : 0.9500 (95.00%)
Precision : 0.9521
Recall    : 0.9500
F1 Score  : 0.9487
CV Accuracy: 0.9300 +/- 0.0420
```

---

## Phase 2 — Backend + ML API (Weeks 3-4)

```bash
# Start ML Service (port 8000)
cd ml_service && uvicorn main:app --reload --port 8000

# Start Backend (port 5000)
cd backend && cp .env.example .env && npm install && npm start
```

### Backend API Routes
| Method | Route | Description |
|--------|-------|-------------|
| POST | /api/predict | Upload photo, get detections, save record |
| GET | /api/students | List students |
| POST | /api/students | Register student |
| GET | /api/attendance/stats | Dashboard stats |
| GET | /api/predict/metrics | ML evaluation metrics |

---

## Phase 3 — Frontend (Weeks 5-6)

```bash
cd frontend && cp .env.local.example .env.local && npm install && npm run dev
# Open: http://localhost:3000
```

---

## Quick Start (All 3 Services)

```bash
# Terminal 1
cd ml_service && uvicorn main:app --reload --port 8000

# Terminal 2
cd backend && npm install && npm start

# Terminal 3
cd frontend && npm install && npm run dev
```

---

## ML Academic Requirements Coverage

| Requirement | Where |
|-------------|-------|
| Data Preprocessing | utils/augment.py |
| Feature Extraction | utils/embeddings.py (ArcFace 512-d) |
| Model Training | utils/train.py (SVM RBF kernel) |
| Train/Test Split | train_test_split(stratify=y) |
| Cross-Validation | StratifiedKFold(n_splits=5) |
| Accuracy/Precision/Recall | Printed + saved to metrics.json |
| Confusion Matrix | Saved as PNG |
| Model Persistence | pickle (svm_model.pkl) |

---

## Deployment

| Service | Platform | Notes |
|---------|----------|-------|
| ML Service | Render / Railway | Python environment |
| Backend | Render / Railway | Node.js environment |
| Frontend | Vercel | Ideal for Next.js |
| Database | MongoDB Atlas | Update MONGO_URI in .env |

### Run the full application with Docker

Install and start Docker Desktop for Windows with the WSL 2 backend enabled. From
the project root in PowerShell, build and start all services:

```powershell
docker compose up --build
```

Open the frontend at <http://localhost:3000>. The backend API is available at
<http://localhost:5000>, and the ML service at <http://localhost:8000/health>.
The first ML image build compiles InsightFace and may take several minutes.

The Compose setup persists MongoDB data, trained models, the dataset in `data`,
and downloaded InsightFace models. Stop the services with:

```powershell
docker compose down
```
