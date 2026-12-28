"""Lists real sentences that each written rule matches: ``uv run python -m xray.rules``.

The matches were read one by one. The verdicts are in ``checked-rules.jsonl``, and the tests
make sure that a change to a rule does not undo them.
"""

import json
import random
import re
import sys
import urllib.request
from pathlib import Path

from . import data

RULES = Path(__file__).parents[2] / "src/engine/rules.json"
CONTRACTS = (
    "https://huggingface.co/datasets/theatticusproject/cuad/resolve/main/CUAD_v1/CUAD_v1.json"
)
SAMPLE = 12


def compiled() -> dict[str, tuple[re.Pattern, re.Pattern | None]]:
    return {
        rule["id"]: (
            re.compile(rule["pattern"], re.I),
            re.compile(rule["not"], re.I) if "not" in rule else None,
        )
        for rule in json.loads(RULES.read_text("utf-8"))
    }


def matches(rule: tuple[re.Pattern, re.Pattern | None], sentence: str) -> bool:
    pattern, exception = rule
    return bool(pattern.search(sentence)) and not (exception and exception.search(sentence))


def tidy(sentence: str) -> str:
    """The data has spaces around punctuation, which real contracts do not."""
    sentence = re.sub(r"\s+([,.;:)])", r"\1", " ".join(sentence.split()))
    return re.sub(r"([(])\s+", r"\1", sentence).replace("`` ", '"').replace(" ''", '"')


def corpus() -> list[str]:
    """Terms of service, and 510 commercial contracts from CUAD (CC BY 4.0)."""
    path = data.CACHE / "cuad.json"
    if not path.exists():
        with urllib.request.urlopen(CONTRACTS, timeout=120) as response:
            path.write_bytes(response.read())
    services = [text for name in ("train", "validation", "test") for text in data.load(name).raw]
    contracts = [
        sentence.group()
        for document in json.loads(path.read_text("utf-8"))["data"]
        for sentence in re.finditer(
            r"[^\n]+?(?:[.;](?=\s)|\n|$)", document["paragraphs"][0]["context"]
        )
        if 25 < len(sentence.group()) < 600
    ]
    return [tidy(sentence) for sentence in services + contracts]


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    sentences = list(dict.fromkeys(corpus()))
    rng = random.Random(2)
    for name, rule in compiled().items():
        found = [sentence for sentence in sentences if matches(rule, sentence)]
        print(f"\n## {name}: {len(found)} of {len(sentences)}")
        for sentence in rng.sample(found, min(SAMPLE, len(found))):
            print(json.dumps({"rule": name, "text": sentence}, ensure_ascii=False))


if __name__ == "__main__":
    main()
