# Fine Print X-Ray

**See what a contract is hiding.** Drop one in and the risky lines light up, with the exact words, a plain explanation and a question to ask before you sign.

**[Open fine-print-xray.vercel.app](https://fine-print-xray.vercel.app)**

[![CI](https://github.com/zohad1/fine-print-xray/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/zohad1/fine-print-xray/actions/workflows/ci.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-0e2433)](LICENSE)

![Scanning a room rental and a job offer, with risky clauses in orange, green and blue](docs/images/demo.webp)

> This is a reading aid, not legal advice. It misses some clauses and marks some harmless ones.

## What you can do

- **Scan your own contract.** PDF, Word or pasted text, read on your own device.
- **Try four samples:** a gym membership, a photo app, a room to rent and a job offer.
- **See the whole contract at once.** Orange can cost you money, blue takes away a right, green lets the other side decide.
- **Copy the questions** and send them to the other side.
- **Read deeper with Claude**, if you have your own Anthropic key. Quotes that are not in the contract word for word are dropped.

| On a computer | On a phone |
| --- | --- |
| ![A photo app's terms with notes beside each clause](docs/images/overlap.webp) | <img src="docs/images/phone.webp" alt="Notes below each clause" width="260"> |

## How often is it right?

A small model finds eight kinds of clause. It learned from the terms of 50 online services, labelled by lawyers. On 1,607 sentences it had never seen:

- it found **84%** of the clauses
- **79%** of what it marked was right

It is 0.2 MB and scores close to language models that are hundreds of times larger. The [comparison](docs/adr/0001-detect-clauses-in-the-browser.md) has the numbers and their weak points.

Written rules find 18 other kinds, such as deposits, renewals and extra hours. They only recognise common wording.

## How it works

- [Step by step, with the reasons](docs/how-it-works.md)
- [Architecture and folder rules](docs/architecture.md)
- [Four ways to find clauses, compared and measured](docs/adr/0001-detect-clauses-in-the-browser.md)
- [Design notes and references](docs/design.md)

Built with Python, scikit-learn, TypeScript, React and Vite.

## Limits

- English only, and no scans or photos
- It cannot notice what a contract leaves out
- It does not know the law where you live

## Run it

You need Node 22.18 or newer. There are no accounts or keys.

```bash
git clone https://github.com/zohad1/fine-print-xray.git
cd fine-print-xray
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm test` | Tests the engine, and that it scores exactly as in Python |
| `npm run build && npm run test:e2e` | Drives the real site on desktop and phone sizes. Needs Chrome |
| `cd model && uv run pytest` | Tests the features and the rules. Needs [uv](https://docs.astral.sh/uv/) |
| `cd model && uv run python -m xray.train` | Downloads the data and trains the model again |

## Licence and data

The code is [MIT](LICENSE). The model learned from [UNFAIR-ToS](https://arxiv.org/abs/1805.01217) by Marco Lippi and others, in the version of [LexGLUE](https://github.com/coastalcph/lex-glue). The rules were checked on it and on [CUAD](https://www.atticusprojectai.org/cuad) by The Atticus Project. Both are CC BY 4.0. The sample contracts and their companies are made up.
