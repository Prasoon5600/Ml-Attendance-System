"""
scripts/collect_data.py
Helper to collect face images from your webcam for dataset building.

Usage:
  python scripts/collect_data.py --name "Alice" --count 5

Controls:
  SPACE  — capture a photo
  Q      — quit
"""

import cv2
import os
import argparse
from pathlib import Path

def collect(name: str, count: int, raw_dir: str = "data/raw"):
    out_dir = Path(raw_dir) / name
    out_dir.mkdir(parents=True, exist_ok=True)

    existing = len(list(out_dir.glob("*.jpg")))
    print(f"Collecting {count} images for '{name}' → {out_dir}")
    print("Press SPACE to capture | Q to quit")

    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        print("[ERROR] Cannot open webcam.")
        return

    captured = 0
    while captured < count:
        ret, frame = cap.read()
        if not ret:
            break

        display = frame.copy()
        cv2.putText(
            display,
            f"{name} | {captured}/{count} captured | SPACE=capture  Q=quit",
            (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2
        )
        cv2.imshow("Capture", display)

        key = cv2.waitKey(1) & 0xFF
        if key == ord(" "):
            filename = out_dir / f"img_{existing + captured + 1:03d}.jpg"
            cv2.imwrite(str(filename), frame)
            captured += 1
            print(f"  Captured {filename}")
        elif key == ord("q"):
            break

    cap.release()
    cv2.destroyAllWindows()
    print(f"\nDone. {captured} images saved for {name}.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--name", required=True, help="Student name (used as folder name)")
    parser.add_argument("--count", type=int, default=5, help="Number of images to capture")
    parser.add_argument("--raw-dir", default="data/raw")
    args = parser.parse_args()
    collect(args.name, args.count, args.raw_dir)
