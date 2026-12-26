"""Reproducible starter classifier training; metrics are diagnostic only."""
import argparse
import json
from pathlib import Path
import joblib
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.metrics import classification_report

BASE = Path(__file__).resolve().parent.parent

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset", type=Path, default=BASE / "data_backup/startup_dataset.csv")
    parser.add_argument("--output", type=Path, default=BASE / "models/startup_classifier.pkl")
    args = parser.parse_args()
    df = pd.read_csv(args.dataset)
    columns = ["industry", "target_customer", "problem", "solution", "business_model"]
    required = [*columns, "market_type"]
    if any(column not in df for column in required):
        raise ValueError("Training CSV is missing required columns")
    if set(df["market_type"].unique()) != {"B2B", "B2C"} or len(df) < 10:
        raise ValueError("Training data must contain B2B and B2C examples")
    text = df[columns].fillna("").astype(str).agg(" ".join, axis=1)
    x_train, x_test, y_train, y_test = train_test_split(text, df["market_type"], test_size=0.2, random_state=42, stratify=df["market_type"])
    model = Pipeline([("tfidf", TfidfVectorizer(max_features=5000, stop_words="english")), ("classifier", LogisticRegression(random_state=42, max_iter=1000))])
    model.fit(x_train, y_train)
    metrics = {"dataset_rows": len(df), "holdout_rows": len(x_test), "seed": 42, "note": "Starter dataset; small holdout does not establish real-world accuracy.", "report": classification_report(y_test, model.predict(x_test), output_dict=True, zero_division=0)}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, args.output)
    args.output.with_suffix(".metrics.json").write_text(json.dumps(metrics, indent=2) + "\n")
    print(json.dumps(metrics, indent=2))

if __name__ == "__main__":
    main()
