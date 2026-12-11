"""
utils/augment.py
Data Augmentation — expands small dataset (2-5 images) to ~50 per student.
Transformations: flip, rotate, brightness, blur, noise
"""

import cv2
import numpy as np
import os
import random
from pathlib import Path


def augment_image(img: np.ndarray) -> list[np.ndarray]:
    """Apply a set of augmentations to a single image. Returns list of variants."""
    augmented = []

    # 1. Horizontal flip
    augmented.append(cv2.flip(img, 1))

    # 2. Slight rotation (-15 to +15 degrees)
    for angle in [-15, -10, 10, 15]:
        h, w = img.shape[:2]
        M = cv2.getRotationMatrix2D((w / 2, h / 2), angle, 1.0)
        rotated = cv2.warpAffine(img, M, (w, h), borderMode=cv2.BORDER_REFLECT)
        augmented.append(rotated)

    # 3. Brightness adjustments
    for gamma in [0.6, 0.8, 1.3, 1.6]:
        table = np.array([
            min(255, int((i / 255.0) ** (1.0 / gamma) * 255))
            for i in range(256)], dtype=np.uint8)
        augmented.append(cv2.LUT(img, table))

    # 4. Gaussian blur (simulate motion / focus variation)
    augmented.append(cv2.GaussianBlur(img, (5, 5), 0))

    # 5. Add Gaussian noise
    noise = np.random.normal(0, 15, img.shape).astype(np.int16)
    noisy = np.clip(img.astype(np.int16) + noise, 0, 255).astype(np.uint8)
    augmented.append(noisy)

    # 6. Flip + rotation combos
    flipped = cv2.flip(img, 1)
    for angle in [-10, 10]:
        h, w = flipped.shape[:2]
        M = cv2.getRotationMatrix2D((w / 2, h / 2), angle, 1.0)
        augmented.append(cv2.warpAffine(flipped, M, (w, h), borderMode=cv2.BORDER_REFLECT))

    return augmented


def augment_dataset(raw_dir: str, aug_dir: str, target_count: int = 50):
    """
    Reads images from raw_dir/<student_name>/,
    applies augmentations, saves to aug_dir/<student_name>/.

    Args:
        raw_dir:      Path to raw dataset root.
        aug_dir:      Path where augmented images will be saved.
        target_count: Desired minimum number of images per student.
    """
    raw_path = Path(raw_dir)
    aug_path = Path(aug_dir)
    aug_path.mkdir(parents=True, exist_ok=True)

    student_dirs = [d for d in raw_path.iterdir() if d.is_dir()]
    if not student_dirs:
        raise FileNotFoundError(f"No student folders found in {raw_dir}")

    for student_dir in student_dirs:
        student_name = student_dir.name
        out_dir = aug_path / student_name
        out_dir.mkdir(parents=True, exist_ok=True)

        images = (
            list(student_dir.glob("*.jpg")) +
            list(student_dir.glob("*.jpeg")) +
            list(student_dir.glob("*.png"))
        )
        if not images:
            print(f"  [WARN] No images found for {student_name}, skipping.")
            continue

        saved = 0
        # Copy originals first
        for img_path in images:
            img = cv2.imread(str(img_path))
            if img is None:
                continue
            cv2.imwrite(str(out_dir / f"orig_{img_path.name}"), img)
            saved += 1

        # Augment until we reach target_count
        while saved < target_count:
            src_path = random.choice(images)
            img = cv2.imread(str(src_path))
            if img is None:
                continue
            variants = augment_image(img)
            for v in variants:
                if saved >= target_count:
                    break
                filename = out_dir / f"aug_{saved:04d}.jpg"
                cv2.imwrite(str(filename), v)
                saved += 1

        print(f"  [OK] {student_name}: {saved} images saved to {out_dir}")

    print(f"\nAugmentation complete. Output: {aug_dir}")


if __name__ == "__main__":
    # Example standalone usage
    augment_dataset(
        raw_dir="data/raw",
        aug_dir="data/augmented",
        target_count=50
    )
