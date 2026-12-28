import { describe, expect, it } from 'vitest';
import { read } from '../../src/engine/detect.ts';
import { toParagraphs } from '../../src/engine/document.ts';
import { letters, normalise, words } from '../../src/engine/features.ts';
import { KINDS } from '../../src/engine/kinds.ts';
import file from '../../src/engine/model.json' with { type: 'json' };
import { Model, type ModelFile } from '../../src/engine/model.ts';
import rules from '../../src/engine/rules.json' with { type: 'json' };
import golden from './golden.json' with { type: 'json' };

const model = new Model(file as ModelFile);

describe('model', () => {
  it('gives the same scores in the browser as in Python', () => {
    for (const { text, scores } of golden) {
      model.score(text).forEach((score, i) => {
        expect(score).toBeCloseTo(scores[i] as number, 3);
      });
    }
  });

  it('has an explanation for everything it can find', () => {
    const all = [...file.labels, ...rules.map(({ id }) => id)].sort();
    expect(all).toEqual(Object.keys(KINDS).sort());
  });

  it('copes with empty and foreign text', () => {
    expect(model.labelsOf('')).toEqual([]);
    expect(model.labelsOf('یہ معاہدہ ہر سال خود بخود جاری رہے گا۔')).toEqual([]);
  });
});

describe('features', () => {
  it('ignores case and punctuation', () => {
    expect(normalise('You MAY-NOT cancel ( "Tinder" ) .')).toBe('you may not cancel tinder');
  });

  it('keeps letters inside one word and counts repeats', () => {
    expect(letters('banana').get('ana')).toBe(2);
    expect([...letters('no fee').keys()]).not.toContain('o f');
    expect(words('at a time').get('at time')).toBe(1);
  });
});

describe('document', () => {
  it('keeps every word at its exact position', () => {
    const text =
      '1. Fees. You pay $5.50 a month, e.g. by card. See Sec. 4.\r\n\r\n  Next paragraph!  ';
    const paragraphs = toParagraphs(text);
    expect(paragraphs.map((p) => p.text)).toEqual([
      '1. Fees. You pay $5.50 a month, e.g. by card. See Sec. 4.',
      'Next paragraph!',
    ]);
    for (const { text: whole, sentences } of paragraphs) {
      for (const { start, end, text: part } of sentences)
        expect(whole.slice(start, end)).toBe(part);
      expect(sentences.map((s) => s.text).join(' ')).toBe(whole);
    }
    expect(paragraphs[0]?.sentences.map((s) => s.text)).toContain(
      'You pay $5.50 a month, e.g. by card.',
    );
  });
});

describe('reading', () => {
  it('points at the exact words', () => {
    const { paragraphs, findings } = read(
      'Membership\nYou get a towel. Your membership renews automatically every month until you cancel. Enjoy the pool.',
      model,
    );
    expect(findings.map((f) => f.title)).toContain(KINDS['renews-itself'].title);
    for (const { paragraph, start, end } of findings) {
      expect(paragraphs[paragraph]?.text.slice(start, end)).toBe(
        'Your membership renews automatically every month until you cancel.',
      );
    }
  });
});
