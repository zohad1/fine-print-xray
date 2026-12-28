# Architecture

```
model/                   Python: trains the detector and checks the rules
  xray/                  data, features, training, rule sampling
  checked-rules.jsonl    matches in real contracts, judged by hand
  report.json            scores on the test set, shown on the site
src/
  reading/               files to text: PDF, Word, plain text
  engine/                text to findings, without any interface code
    features.ts          the same features as model/xray/text.py
    model.json           weights written by Python
    rules.json           18 written rules, shared with Python
    kinds.ts             title, meaning and question for each kind
    claude.ts            optional reading with the visitor's own key
  features/              one folder for each part of the page
  examples/              four made-up contracts
tests/                   unit and browser tests
```

## Rules

- `engine/` and `reading/` never import from `features/`.
- A finding always holds a position in the contract. The page shows the contract's own words at that position, so it cannot show words that are not there.
- `rules.json` is the only copy of the rules. Python tests it, and the browser runs it.
- Python also writes `tests/unit/golden.json`, sentences with their scores. The browser must give the same scores.

## Why there is no server

A contract is private, and a server would have to be trusted, paid for and secured. The model is small enough to download, so there is nothing for a server to do. `vercel.json` sets a content security policy that lets the page contact only itself and Anthropic.
