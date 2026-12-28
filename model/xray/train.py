"""Fits the detector: ``uv run python -m xray.train``."""

import json
import sys
from pathlib import Path

import numpy as np
from scipy.sparse import csr_matrix, hstack
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import f1_score, precision_recall_fscore_support
from sklearn.model_selection import KFold
from sklearn.svm import LinearSVC

from . import data, text

ROOT = Path(__file__).parents[2]
MODEL = ROOT / "src/engine/model.json"
GOLDEN = ROOT / "tests/unit/golden.json"
REPORT = ROOT / "model/report.json"

KEPT_PER_LABEL = 3000
"""Features with the largest weights. The rest changes the scores by less than they vary."""
STEPS = 127
"""Weights are rounded to whole numbers in this range, which fit in one byte."""


class Features:
    """Two weighted counts side by side: runs of words and runs of letters."""

    def __init__(self, vocabulary: tuple[list[str], list[str]] | None = None) -> None:
        word, letter = vocabulary or (None, None)
        self.parts = [
            TfidfVectorizer(
                analyzer=text.words, vocabulary=word, sublinear_tf=True, min_df=1 if word else 2
            ),
            TfidfVectorizer(
                analyzer=text.letters,
                vocabulary=letter,
                sublinear_tf=True,
                min_df=1 if letter else 3,
            ),
        ]

    def fit(self, texts: list[str]) -> csr_matrix:
        return hstack([part.fit_transform(texts) for part in self.parts]).tocsr()

    def of(self, texts: list[str]) -> csr_matrix:
        return hstack([part.transform(texts) for part in self.parts]).tocsr()

    @property
    def names(self) -> tuple[list[str], list[str]]:
        word, letter = (list(part.get_feature_names_out()) for part in self.parts)
        return word, letter

    @property
    def rarity(self) -> np.ndarray:
        return np.concatenate([part.idf_ for part in self.parts])


def fit(features: csr_matrix, labels: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """One straight-line boundary for each label."""
    models = [
        LinearSVC(C=0.5, class_weight="balanced", random_state=0).fit(features, column)
        for column in labels.T
    ]
    return np.array([m.coef_[0] for m in models]), np.array([m.intercept_[0] for m in models])


def smaller_vocabulary(features: Features, weights: np.ndarray) -> tuple[list[str], list[str]]:
    kept = np.unique(np.argsort(-np.abs(weights), axis=1)[:, :KEPT_PER_LABEL])
    word, letter = features.names
    return (
        [word[i] for i in kept if i < len(word)],
        [letter[i - len(word)] for i in kept if i >= len(word)],
    )


def best_threshold(scores: np.ndarray, labels: np.ndarray) -> float:
    candidates = np.unique(np.quantile(scores, np.linspace(0.9, 1, 300)))
    return float(max(candidates, key=lambda limit: f1_score(labels, scores > limit)))


def held_out_scores(features: csr_matrix, labels: np.ndarray) -> np.ndarray:
    """Scores every sentence with a model that has not seen it, to choose the thresholds."""
    scores = np.zeros(labels.shape)
    for seen, unseen in KFold(5).split(labels):
        weights, bias = fit(features[seen], labels[seen])
        scores[unseen] = features[unseen] @ weights.T + bias
    return scores


def main() -> None:
    parts = data.load("train"), data.load("validation")
    texts = [text for part in parts for text in part.texts]
    labels = np.concatenate([part.labels for part in parts])
    test = data.load("test")

    everything = Features()
    weights, _ = fit(everything.fit(texts), labels)
    features = Features(smaller_vocabulary(everything, weights))
    known = features.fit(texts)
    weights, bias = fit(known, labels)
    held_out = held_out_scores(known, labels)
    thresholds = np.array([best_threshold(held_out[:, i], labels[:, i]) for i in range(len(bias))])

    scale = np.abs(weights).max(axis=1) / STEPS
    rounded = np.round(weights / scale[:, None]).astype(int)
    rarity = np.round(features.rarity, 3)

    def score(texts: list[str]) -> np.ndarray:
        # The shipped numbers are rounded, so the rounded ones are measured.
        for part, idf in zip(
            features.parts, np.split(rarity, [len(features.names[0])]), strict=True
        ):
            part.idf_ = idf
        return features.of(texts) @ (rounded * scale[:, None]).T + bias

    on_test = score(test.texts)
    found = on_test > thresholds

    word, letter = features.names
    model = {
        "labels": data.LABELS,
        "words": word,
        "letters": letter,
        "rarity": rarity.tolist(),
        "weights": rounded.tolist(),
        "scale": [float(f"{value:.6g}") for value in scale],
        # Moved so that a score above zero means "found".
        "bias": [float(f"{value:.6g}") for value in bias - thresholds],
    }
    MODEL.write_text(json.dumps(model, separators=(",", ":"), ensure_ascii=False), "utf-8")

    chosen = np.flatnonzero(test.labels.any(axis=1))[::12].tolist() + list(range(0, 400, 40))
    golden = [
        {"text": test.raw[i], "scores": np.round(on_test[i] - thresholds, 4).tolist()}
        for i in chosen
    ]
    GOLDEN.write_text(json.dumps(golden, indent=1, ensure_ascii=False) + "\n", "utf-8")

    report = evaluate(test.labels, found) | {"features": len(word) + len(letter)}
    REPORT.write_text(json.dumps(report, indent=2) + "\n", "utf-8")
    json.dump(report, sys.stdout, indent=2)


def evaluate(labels: np.ndarray, found: np.ndarray) -> dict:
    """The benchmark's own scores, with "nothing found" as a ninth label, and one row a label."""

    def with_nothing(table: np.ndarray) -> np.ndarray:
        return np.column_stack([table, ~table.any(axis=1)])

    def rounded(values: tuple) -> list[float]:
        return [round(float(value), 3) for value in values]

    pairs = with_nothing(labels), with_nothing(found)
    each = precision_recall_fscore_support(labels, found, average=None, zero_division=0)
    flagged = precision_recall_fscore_support(
        labels.any(axis=1), found.any(axis=1), average="binary"
    )
    return {
        "sentences": len(labels),
        "micro_f1": round(float(f1_score(*pairs, average="micro")), 3),
        "macro_f1": round(float(f1_score(*pairs, average="macro")), 3),
        "any_label": dict(zip(("precision", "recall", "f1"), rounded(flagged[:3]), strict=True)),
        "labels": {
            name: dict(zip(("precision", "recall", "f1"), rounded(row[:3]), strict=True))
            | {"sentences": int(row[3])}
            for name, row in zip(data.LABELS, zip(*each, strict=True), strict=True)
        },
    }


if __name__ == "__main__":
    main()
