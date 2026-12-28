"""Downloads the labelled contracts, pinned by hash.

UNFAIR-ToS: 9,414 sentences from the terms of 50 online services, labelled by lawyers.
Lippi et al., 2019 (CLAUDETTE), in the split of LexGLUE, Chalkidis et al., 2022. CC BY 4.0.
"""

import hashlib
import urllib.request
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd

from .text import normalise

CACHE = Path(__file__).parents[1] / ".data"
SOURCE = "https://huggingface.co/datasets/coastalcph/lex_glue/resolve/main/unfair_tos"
HASHES = {
    "train": "09d6d53aa05a1338d399da97f36cae171ca0a85990402318d134a8c668c86182",
    "validation": "6429ccec1085241b05083880fb73548361bc8fd05a6764152f9b8e43e4c177e6",
    "test": "cf3a30be32f5635bc269b12685290a27b144ad837391e776a2070ff0c3a521c4",
}

LABELS = [
    "limited-liability",
    "ended-by-them",
    "changed-by-them",
    "content-removed",
    "agree-by-using",
    "their-law",
    "their-court",
    "arbitration",
]


@dataclass(frozen=True)
class Split:
    raw: list[str]
    texts: list[str]
    labels: np.ndarray
    """One row for each sentence, one column for each of ``LABELS``."""


def load(name: str) -> Split:
    frame = pd.read_parquet(_fetch(name))
    raw = [text.strip() for text in frame["text"]]
    labels = np.array([[i in row for i in range(len(LABELS))] for row in frame["labels"]])
    return Split(raw, [normalise(text) for text in raw], labels)


def _fetch(name: str) -> Path:
    path = CACHE / f"{name}.parquet"
    if not path.exists():
        CACHE.mkdir(exist_ok=True)
        url = f"{SOURCE}/{name}-00000-of-00001.parquet"
        with urllib.request.urlopen(url, timeout=60) as response:
            path.write_bytes(response.read())
    found = hashlib.sha256(path.read_bytes()).hexdigest()
    if found != HASHES[name]:
        path.unlink()
        raise ValueError(f"{name} is not the file this project was built with: {found}")
    return path
