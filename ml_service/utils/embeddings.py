"""
utils/embeddings.py
Feature Extraction — RetinaFace (detection) + ArcFace (512-d embeddings)
Uses the `insightface` library.
"""

import numpy as np
import cv2
import pickle
import os
from pathlib import Path

try:
    import insightface
    from insightface.app import FaceAnalysis
except ImportError:
    raise ImportError("Run: pip install insightface onnxruntime")


# ── Singleton face analysis app (loaded once) ─────────────────────────────────
_face_app: FaceAnalysis | None = None


def get_face_app() -> FaceAnalysis:
    """Load the InsightFace model once and cache it."""
    global _face_app
    if _face_app is None:
        print("[embeddings] Loading InsightFace (RetinaFace + ArcFace)...")
        _face_app = FaceAnalysis(
            name="buffalo_l",           # Best accuracy model bundle
            providers=["CPUExecutionProvider"]  # Change to CUDAExecutionProvider for GPU
        )
        _face_app.prepare(ctx_id=0, det_size=(640, 640))
        print("[embeddings] Model loaded.")
    return _face_app


def get_embedding(image: np.ndarray) -> np.ndarray | None:
    """
    Detect the largest face in an image and return its 512-d ArcFace embedding.

    Args:
        image: BGR numpy array (as returned by cv2.imread).

    Returns:
        512-dimensional float32 numpy array, or None if no face detected.
    """
    app = get_face_app()
    faces = app.get(image)

    if not faces:
        return None

    # Pick face with largest bounding box area
    largest = max(faces, key=lambda f: (f.bbox[2] - f.bbox[0]) * (f.bbox[3] - f.bbox[1]))
    return largest.normed_embedding  # Already L2-normalised, shape (512,)


def get_all_embeddings(image: np.ndarray) -> list[dict]:
    """
    Return embeddings + bounding boxes for ALL faces in an image.
    Used during prediction on a class photo.

    Returns:
        List of {"embedding": np.ndarray, "bbox": [x1,y1,x2,y2]}
    """
    app = get_face_app()
    faces = app.get(image)
    results = []
    for face in faces:
        results.append({
            "embedding": face.normed_embedding,
            "bbox": face.bbox.astype(int).tolist()
        })
    return results


def build_embedding_dataset(aug_dir: str, output_path: str = "data/embeddings.pkl"):
    """
    Iterate over augmented dataset, extract embeddings, and save X, y arrays.

    Directory structure expected:
        aug_dir/
            student_name_1/
                aug_0001.jpg
                ...
            student_name_2/
                ...

    Output:
        Pickled dict {"X": np.ndarray [N, 512], "y": list[str], "labels": list[str]}
    """
    aug_path = Path(aug_dir)
    X, y = [], []
    skipped = 0

    student_dirs = sorted([d for d in aug_path.iterdir() if d.is_dir()])
    if not student_dirs:
        raise FileNotFoundError(f"No student folders in {aug_dir}")

    label_set = [d.name for d in student_dirs]
    print(f"[embeddings] Found {len(label_set)} students: {label_set}")

    for student_dir in student_dirs:
        student_name = student_dir.name
        image_files = (
            list(student_dir.glob("*.jpg")) +
            list(student_dir.glob("*.png")) +
            list(student_dir.glob("*.jpeg"))
        )

        print(f"  Processing {student_name} ({len(image_files)} images)...")
        for img_path in image_files:
            img = cv2.imread(str(img_path))
            if img is None:
                skipped += 1
                continue
            emb = get_embedding(img)
            if emb is None:
                skipped += 1
                continue
            X.append(emb)
            y.append(student_name)

        print(f"    → {y.count(student_name)} embeddings extracted for {student_name}")

    X_arr = np.array(X, dtype=np.float32)
    os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)

    with open(output_path, "wb") as f:
        pickle.dump({"X": X_arr, "y": y, "labels": label_set}, f)

    print(f"\n[embeddings] Done. Shape: {X_arr.shape}, skipped: {skipped}")
    print(f"[embeddings] Saved to {output_path}")
    return X_arr, y, label_set


if __name__ == "__main__":
    build_embedding_dataset("data/augmented", "data/embeddings.pkl")
