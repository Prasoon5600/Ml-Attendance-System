"""
ml_service/main.py
FastAPI ML Service — exposes /train and /predict endpoints.
"""

import io
import os
import json
import numpy as np
import cv2
from pathlib import Path
from typing import List

from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from utils.embeddings import get_embedding, get_all_embeddings
from utils.train import load_model, train_and_evaluate, METRICS_PATH


app = FastAPI(title="ML Attendance Service", version="1.0.0")

# Allow requests from the Node.js backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Load model at startup (if available) ──────────────────────────────────────
_clf = None
_le = None

CONFIDENCE_THRESHOLD = 0.55  # Below this → mark as "Unknown"


@app.on_event("startup")
def startup_event():
    global _clf, _le
    try:
        _clf, _le = load_model()
        print(f"[startup] Model loaded. Classes: {list(_le.classes_)}")
    except FileNotFoundError:
        print("[startup] No trained model found. POST /train to create one.")


# ── Health check ──────────────────────────────────────────────────────────────
@app.get("/health")
def health():
    return {
        "status": "ok",
        "model_loaded": _clf is not None,
        "classes": list(_le.classes_) if _le else []
    }


# ── Metrics ───────────────────────────────────────────────────────────────────
@app.get("/metrics")
def get_metrics():
    """Return the last training evaluation metrics."""
    if not os.path.exists(METRICS_PATH):
        raise HTTPException(404, "No metrics found. Train the model first.")
    with open(METRICS_PATH) as f:
        return json.load(f)


# ── Train ─────────────────────────────────────────────────────────────────────
class TrainRequest(BaseModel):
    embeddings_path: str = "data/embeddings.pkl"
    test_size: float = 0.2
    use_cross_val: bool = True


@app.post("/train")
def train(req: TrainRequest, background_tasks: BackgroundTasks):
    """
    Trigger SVM training on the pre-generated embeddings.
    Reloads the model after training.
    """
    global _clf, _le
    try:
        metrics = train_and_evaluate(
            embeddings_path=req.embeddings_path,
            test_size=req.test_size,
            use_cross_val=req.use_cross_val,
        )
        _clf, _le = load_model()
        return {"status": "success", "metrics": metrics}
    except Exception as e:
        raise HTTPException(500, str(e))


# ── Predict (single image) ────────────────────────────────────────────────────
@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    """
    Accept a class photo and return all detected students with confidence scores.

    Response:
    {
      "detections": [
        {
          "name": "Alice",
          "confidence": 0.92,
          "bbox": [x1, y1, x2, y2]
        },
        ...
      ],
      "total_faces": 3,
      "identified": 2,
      "unknown": 1
    }
    """
    if _clf is None or _le is None:
        raise HTTPException(503, "Model not loaded. POST /train first.")

    # Read uploaded image
    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        raise HTTPException(400, "Could not decode image.")

    # Detect all faces + extract embeddings
    face_data = get_all_embeddings(img)
    if not face_data:
        return {"detections": [], "total_faces": 0, "identified": 0, "unknown": 0}

    detections = []
    identified = 0
    unknown = 0

    for face in face_data:
        emb = face["embedding"].reshape(1, -1)
        proba = _clf.predict_proba(emb)[0]
        class_idx = int(np.argmax(proba))
        confidence = float(proba[class_idx])
        name = _le.inverse_transform([class_idx])[0]

        if confidence < CONFIDENCE_THRESHOLD:
            name = "Unknown"
            unknown += 1
        else:
            identified += 1

        detections.append({
            "name": name,
            "confidence": round(confidence, 3),
            "bbox": face["bbox"],
        })

    return {
        "detections": detections,
        "total_faces": len(detections),
        "identified": identified,
        "unknown": unknown,
    }


# ── Predict from base64 (for browser uploads) ─────────────────────────────────
class PredictBase64Request(BaseModel):
    image_base64: str  # base64-encoded image string


@app.post("/predict/base64")
async def predict_base64(req: PredictBase64Request):
    """Same as /predict but accepts base64-encoded image string."""
    import base64
    if _clf is None or _le is None:
        raise HTTPException(503, "Model not loaded.")
    try:
        img_bytes = base64.b64decode(req.image_base64)
        nparr = np.frombuffer(img_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    except Exception:
        raise HTTPException(400, "Invalid base64 image.")

    if img is None:
        raise HTTPException(400, "Could not decode image.")

    face_data = get_all_embeddings(img)
    if not face_data:
        return {"detections": [], "total_faces": 0, "identified": 0, "unknown": 0}

    detections = []
    identified = 0
    unknown = 0

    for face in face_data:
        emb = face["embedding"].reshape(1, -1)
        proba = _clf.predict_proba(emb)[0]
        class_idx = int(np.argmax(proba))
        confidence = float(proba[class_idx])
        name = _le.inverse_transform([class_idx])[0]

        if confidence < CONFIDENCE_THRESHOLD:
            name = "Unknown"
            unknown += 1
        else:
            identified += 1

        detections.append({
            "name": name,
            "confidence": round(confidence, 3),
            "bbox": face["bbox"],
        })

    return {
        "detections": detections,
        "total_faces": len(face_data),
        "identified": identified,
        "unknown": unknown,
    }
