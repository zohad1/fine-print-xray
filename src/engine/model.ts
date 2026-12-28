import { letters, normalise, words } from './features.ts';

/** Written by `model/xray/train.py`. */
export interface ModelFile {
  labels: string[];
  words: string[];
  letters: string[];
  /** How rare each feature is in the training data. Words first, then letters. */
  rarity: number[];
  /** Whole numbers from -127 to 127, one row for each label. */
  weights: number[][];
  scale: number[];
  bias: number[];
}

export class Model {
  private readonly file: ModelFile;
  private readonly wordAt: Map<string, number>;
  private readonly letterAt: Map<string, number>;

  constructor(file: ModelFile) {
    this.file = file;
    this.wordAt = new Map(file.words.map((word, i) => [word, i]));
    this.letterAt = new Map(file.letters.map((run, i) => [run, i + file.words.length]));
  }

  /** One score for each label. Above zero means the sentence has that kind of clause. */
  score(sentence: string): number[] {
    const text = normalise(sentence);
    const features = [
      ...this.weigh(words(text), this.wordAt),
      ...this.weigh(letters(text), this.letterAt),
    ];
    return this.file.weights.map((row, label) => {
      let sum = 0;
      for (const [at, value] of features) sum += value * (row[at] ?? 0);
      return sum * (this.file.scale[label] ?? 0) + (this.file.bias[label] ?? 0);
    });
  }

  /** The labels found in a sentence. */
  labelsOf(sentence: string): string[] {
    const scores = this.score(sentence);
    return this.file.labels.filter((_, i) => (scores[i] ?? 0) > 0);
  }

  /** TF-IDF: a feature counts more when it is frequent here and rare elsewhere. */
  private weigh(counts: Map<string, number>, at: Map<string, number>): [number, number][] {
    const weighed: [number, number][] = [];
    let squares = 0;
    for (const [name, count] of counts) {
      const index = at.get(name);
      if (index === undefined) continue;
      const value = (1 + Math.log(count)) * (this.file.rarity[index] ?? 0);
      weighed.push([index, value]);
      squares += value * value;
    }
    const length = Math.sqrt(squares) || 1;
    return weighed.map(([index, value]) => [index, value / length]);
  }
}
