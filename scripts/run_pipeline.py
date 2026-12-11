"""
scripts/run_pipeline.py
Master pipeline script — run any or all phases with flags.

Usage:
  python scripts/run_pipeline.py --all
  python scripts/run_pipeline.py --augment
  python scripts/run_pipeline.py --embed
  python scripts/run_pipeline.py --train
"""

import argparse
import sys
import os

# Ensure ml_service is on the path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))


def step_augment():
    from ml_service.utils.augment import augment_dataset
    print("\n═══ STEP 1: DATA AUGMENTATION ═══")
    augment_dataset(
        raw_dir="data/raw",
        aug_dir="data/augmented",
        target_count=50,
    )


def step_embed():
    from ml_service.utils.embeddings import build_embedding_dataset
    print("\n═══ STEP 2: EMBEDDING GENERATION ═══")
    build_embedding_dataset(
        aug_dir="data/augmented",
        output_path="data/embeddings.pkl",
    )


def step_train():
    from ml_service.utils.train import train_and_evaluate
    print("\n═══ STEP 3: SVM TRAINING & EVALUATION ═══")
    metrics = train_and_evaluate(
        embeddings_path="data/embeddings.pkl",
        test_size=0.2,
        use_cross_val=True,
    )
    print(f"\n✅ Final Accuracy: {metrics['accuracy']*100:.2f}%")
    if metrics.get("cross_val_mean"):
        print(f"✅ Cross-Val:      {metrics['cross_val_mean']*100:.2f}% ± {metrics['cross_val_std']*100:.2f}%")


def main():
    parser = argparse.ArgumentParser(description="ML Attendance Pipeline")
    parser.add_argument("--all",     action="store_true", help="Run all phases")
    parser.add_argument("--augment", action="store_true", help="Phase 1: Augmentation")
    parser.add_argument("--embed",   action="store_true", help="Phase 2: Embedding")
    parser.add_argument("--train",   action="store_true", help="Phase 3: Train SVM")
    args = parser.parse_args()

    if not any(vars(args).values()):
        parser.print_help()
        sys.exit(0)

    if args.all or args.augment:
        step_augment()
    if args.all or args.embed:
        step_embed()
    if args.all or args.train:
        step_train()

    print("\n✅ Pipeline complete!")


if __name__ == "__main__":
    main()
