/**
 * Turns a sentence into the pieces the model counts. `model/xray/text.py` does the same during
 * training, and `tests/unit/golden.json` checks that both agree.
 */

/** Lower case, letters and digits only. */
export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s]/gu, ' ')
    .trim()
    .replace(/\s+/gu, ' ');
}

/** Runs of one to three words. Single letters are left out. */
export function words(normalised: string): Map<string, number> {
  const tokens = normalised.split(' ').filter((token) => [...token].length > 1);
  const found = new Map<string, number>();
  for (let size = 1; size <= 3; size++) {
    for (let start = 0; start + size <= tokens.length; start++) {
      add(found, tokens.slice(start, start + size).join(' '));
    }
  }
  return found;
}

/** Runs of three to five letters inside each word, with a space on both sides. */
export function letters(normalised: string): Map<string, number> {
  const found = new Map<string, number>();
  for (const token of normalised.split(' ')) {
    if (!token) continue;
    const padded = [' ', ...token, ' '];
    for (let size = 3; size <= 5; size++) {
      if (padded.length <= size) {
        add(found, padded.join(''));
        break;
      }
      for (let start = 0; start + size <= padded.length; start++) {
        add(found, padded.slice(start, start + size).join(''));
      }
    }
  }
  return found;
}

const add = (counts: Map<string, number>, key: string) =>
  counts.set(key, (counts.get(key) ?? 0) + 1);
