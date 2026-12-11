"""
utils/train.py
SVM Training, Evaluation, and Model Persistence.
Satisfies academic ML requirements:
  - train/test split
  - cross-validation
  - accuracy, precision, recall, confusion matrix
"""

import pickle
import numpy as np
import os
import json
from pathlib import Path

from sklearn.svm import SVC
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report,
)
import matplotlib
matplotlib.use("Agg")  # Non-interactive backend for servers
import matplotlib.pyplot as plt
import seaborn as sns


MODEL_PATH = "ml_service/models/svm_model.pkl"
ENCODER_PATH = "ml_service/models/label_encoder.pkl"
METRICS_PATH = "ml_service/models/metrics.json"
CONFUSION_MATRIX_PATH = "ml_service/models/confusion_matrix.png"


def train_and_evaluate(
    embeddings_path: str = "data/embeddings.pkl",
    test_size: float = 0.2,
    random_state: int = 42,
    use_cross_val: bool = True,
):
    """
    Train an SVM on ArcFace embeddings and fully evaluate it.

    Args:
        embeddings_path: Path to pickled {"X", "y", "labels"} dict.
        test_size:        Fraction of data for testing.
        random_state:     Seed for reproducibility.
        use_cross_val:    Whether to run 5-fold cross-validation.

    Returns:
        dict of metrics.
    """
    # ── Load embeddings ───────────────────────────────────────────────────────
    with open(embeddings_path, "rb") as f:
        data = pickle.load(f)

    X: np.ndarray = data["X"]
    y_raw: list = data["y"]
    labels: list = data["labels"]

    print(f"[train] Dataset: {X.shape[0]} samples, {X.shape[1]} features, {len(labels)} classes")

    # ── Encode string labels to integers ─────────────────────────────────────
    le = LabelEncoder()
    y = le.fit_transform(y_raw)

    # ── Train / Test Split ────────────────────────────────────────────────────
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, stratify=y, random_state=random_state
    )
    print(f"[train] Split: {len(X_train)} train / {len(X_test)} test")

    # ── Train SVM ─────────────────────────────────────────────────────────────
    # RBF kernel handles non-linear boundaries; probability=True enables confidence scores
    clf = SVC(kernel="rbf", C=10.0, gamma="scale", probability=True, random_state=random_state)
    clf.fit(X_train, y_train)
    print("[train] SVM training complete.")

    # ── Evaluate on test set ──────────────────────────────────────────────────
    y_pred = clf.predict(X_test)

    acc = accuracy_score(y_test, y_pred)
    prec = precision_score(y_test, y_pred, average="weighted", zero_division=0)
    rec = recall_score(y_test, y_pred, average="weighted", zero_division=0)
    f1 = f1_score(y_test, y_pred, average="weighted", zero_division=0)
    cm = confusion_matrix(y_test, y_pred)

    print("\n" + "=" * 50)
    print(f"  Accuracy  : {acc:.4f} ({acc*100:.2f}%)")
    print(f"  Precision : {prec:.4f}")
    print(f"  Recall    : {rec:.4f}")
    print(f"  F1 Score  : {f1:.4f}")
    print("=" * 50)
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred, target_names=le.classes_))

    # ── Cross-Validation (for robust small-dataset evaluation) ────────────────
    cv_scores = None
    if use_cross_val and len(X) >= 10:
        print("\n[train] Running 5-fold Stratified Cross-Validation...")
        skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=random_state)
        cv_clf = SVC(kernel="rbf", C=10.0, gamma="scale", probability=True)
        cv_scores = cross_val_score(cv_clf, X, y, cv=skf, scoring="accuracy")
        print(f"  CV Accuracy: {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")

    # ── Confusion Matrix plot ─────────────────────────────────────────────────
    os.makedirs("ml_service/models", exist_ok=True)
    _plot_confusion_matrix(cm, le.classes_, CONFUSION_MATRIX_PATH)
    print(f"[train] Confusion matrix saved to {CONFUSION_MATRIX_PATH}")

    # ── Save model + encoder ──────────────────────────────────────────────────
    with open(MODEL_PATH, "wb") as f:
        pickle.dump(clf, f)
    with open(ENCODER_PATH, "wb") as f:
        pickle.dump(le, f)
    print(f"[train] Model saved to {MODEL_PATH}")

    # ── Save metrics JSON ─────────────────────────────────────────────────────
    metrics = {
        "accuracy": round(acc, 4),
        "precision": round(prec, 4),
        "recall": round(rec, 4),
        "f1_score": round(f1, 4),
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "num_classes": int(len(labels)),
        "classes": list(le.classes_),
        "cross_val_mean": round(float(cv_scores.mean()), 4) if cv_scores is not None else None,
        "cross_val_std": round(float(cv_scores.std()), 4) if cv_scores is not None else None,
        "confusion_matrix": cm.tolist(),
    }
    with open(METRICS_PATH, "w") as f:
        json.dump(metrics, f, indent=2)
    print(f"[train] Metrics saved to {METRICS_PATH}")

    return metrics


def _plot_confusion_matrix(cm: np.ndarray, class_names: list, path: str):
    fig, ax = plt.subplots(figsize=(max(6, len(class_names)), max(5, len(class_names) - 1)))
    sns.heatmap(
        cm, annot=True, fmt="d", cmap="Blues",
        xticklabels=class_names, yticklabels=class_names, ax=ax
    )
    ax.set_xlabel("Predicted Label")
    ax.set_ylabel("True Label")
    ax.set_title("SVM Confusion Matrix")
    plt.tight_layout()
    plt.savefig(path, dpi=150)
    plt.close()


def load_model():
    """Load the saved SVM model and label encoder. Returns (clf, le)."""
    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(f"Model not found at {MODEL_PATH}. Run training first.")
    with open(MODEL_PATH, "rb") as f:
        clf = pickle.load(f)
    with open(ENCODER_PATH, "rb") as f:
        le = pickle.load(f)
    return clf, le


if __name__ == "__main__":
    train_and_evaluate("data/embeddings.pkl")
