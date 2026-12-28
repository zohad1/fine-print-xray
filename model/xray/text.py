"""Turns a sentence into the pieces the model counts.

``src/engine/features.ts`` does the same in the browser. A shared list of sentences and scores
in ``tests/unit/golden.json`` checks that both agree.
"""

import re

WORDS = (1, 3)
LETTERS = (3, 5)


def normalise(text: str) -> str:
    """Lower case, letters and digits only. Real contracts and the data differ in punctuation."""
    return " ".join(re.sub(r"[^\w\s]|_", " ", text.lower()).split())


def words(text: str) -> list[str]:
    """Runs of one to three words. Single letters are left out."""
    tokens = [token for token in text.split() if len(token) > 1]
    return [
        " ".join(tokens[start : start + size])
        for size in range(WORDS[0], WORDS[1] + 1)
        for start in range(len(tokens) - size + 1)
    ]


def letters(text: str) -> list[str]:
    """Runs of three to five letters inside each word, with a space on both sides.

    They let the model recognise a word it has not seen in that form, such as "terminating".
    """
    found: list[str] = []
    for token in text.split():
        padded = f" {token} "
        for size in range(LETTERS[0], LETTERS[1] + 1):
            if len(padded) <= size:
                found.append(padded)
                break
            for start in range(len(padded) - size + 1):
                found.append(padded[start : start + size])
    return found
