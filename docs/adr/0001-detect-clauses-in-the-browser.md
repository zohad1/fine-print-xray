# ADR 1: Find clauses in the browser with a small trained model and written rules

**Status:** accepted, 29 December 2026

## Context

A contract is private, and people want to check one before signing, often once. The site must cost nothing to run or use, must never invent a clause, and must say how often it is wrong.

## Options

| Option | For | Against |
| --- | --- | --- |
| Language model through our own server | Best understanding | Costs money for every visitor, and the contract leaves their device |
| A BERT model in the browser | Learns from examples | A download of 25 to 110 MB |
| Written rules only | Small, easy to explain | Miss anything worded differently |
| **Small linear model and rules, with an optional Claude reading** | Free, private and measured | Understands less than a language model |

## Measurements

UNFAIR-ToS holds 9,414 sentences from the terms of 50 online services, labelled by lawyers with eight kinds of clause. All scores use the 1,607 test sentences of the LexGLUE benchmark and its scoring, which adds "none" as a ninth label.

| Model | Micro F1 | Macro F1 | Size |
| --- | --- | --- | --- |
| **Ours** | **95.0** | **79.6** | **about 0.2 MB compressed** |
| TF-IDF and SVM, published | 94.7 | 75.0 | |
| RoBERTa, published | 95.2 | 79.2 | hundreds of MB |
| BERT, published | 95.6 | 81.3 | hundreds of MB |
| Legal-BERT, published | 96.0 | 83.0 | hundreds of MB |

Published numbers are from the [LexGLUE leaderboard](https://github.com/coastalcph/lex-glue). Micro F1 is high for everyone because most sentences are ordinary. The more useful figures are for "is this sentence one of the eight kinds?": ours finds **84%** of them, and **79%** of what it marks is right.

Two cautions. Four model sizes were compared on this same test set, and their macro F1 differed by up to 2.6 points, so gaps that small between rows mean little. Some kinds are also rare: arbitration appears in only 7 test sentences.

## Decision

- A linear model over runs of words and runs of letters, trained in Python and shipped as one JSON file. Letters matter: they connect "terminate", "terminating" and "termination".
- Written rules for 18 other kinds, such as renewals, deposits and extra hours. No free labelled data covers leases or job offers in the same way.
- A visitor with an Anthropic key can ask Claude for a deeper reading. Every quote it returns is searched for in the contract, and dropped if it is not there word for word.

## How the rules were checked

They ran over 130,619 sentences from UNFAIR-ToS and [CUAD](https://www.atticusprojectai.org/cuad), and a random sample of up to 12 matches for each was read by hand. The verdicts are in [`model/checked-rules.jsonl`](../../model/checked-rules.jsonl).

The rules were adjusted using the same contracts, so expect them to do a little worse on new ones. Entry at will and training costs had no matches at all in this data. They are tested with written examples only.

## Consequences

- The contract never leaves the device unless the visitor chooses the Claude reading.
- The model learned from the terms of online services, so it is less certain on other contracts.
- English only.
