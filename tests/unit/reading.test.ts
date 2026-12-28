import { describe, expect, it } from 'vitest';
import { findQuote, highestCost, keepRealQuotes } from '../../src/engine/claude.ts';
import { read } from '../../src/engine/detect.ts';
import { MOST_CHARACTERS, toParagraphs } from '../../src/engine/document.ts';
import file from '../../src/engine/model.json' with { type: 'json' };
import { Model, type ModelFile } from '../../src/engine/model.ts';
import { EXAMPLES } from '../../src/examples/examples.ts';
import { cut } from '../../src/features/contract/pieces.ts';
import { layOut, paragraphAt } from '../../src/features/plate/draw.ts';
import { joinLines, readFile } from '../../src/reading/files.ts';

const model = new Model(file as ModelFile);

describe('sample contracts', () => {
  const kindsIn = (id: string) => {
    const { findings } = read(EXAMPLES.find((e) => e.id === id)?.text ?? '', model);
    return findings.map((finding) => finding.id.split(':')[2]);
  };

  it('finds what was hidden in each of them', () => {
    expect(kindsIn('gym')).toEqual(
      expect.arrayContaining(['no-refund', 'renews-itself', 'exit-fee', 'ended-by-them']),
    );
    expect(kindsIn('app')).toEqual(
      expect.arrayContaining(['content-licence', 'their-court', 'limited-liability']),
    );
    expect(kindsIn('rental')).toEqual(
      expect.arrayContaining(['deposit-kept', 'entry-at-will', 'repairs-on-you']),
    );
    expect(kindsIn('job')).toEqual(
      expect.arrayContaining(['no-competing', 'work-is-theirs', 'unpaid-hours', 'no-criticism']),
    );
  });
});

describe('quotes from Claude', () => {
  const paragraphs = toParagraphs('First part.\nYou must  pay “all” costs (100%). It’s final.');

  it('are found even when spaces and quotation marks differ', () => {
    const place = findQuote(paragraphs, 'You must pay "all" costs (100%).');
    expect(place).toEqual({ paragraph: 1, start: 0, end: 33 });
    expect(findQuote(paragraphs, "costs (100%). It's final.")?.paragraph).toBe(1);
  });

  it('are dropped when the words are not in the contract', () => {
    const rest = { title: 't', means: 'm', ask: 'a', group: 'money' } as const;
    const { findings, dropped } = keepRealQuotes(paragraphs, [
      { quote: 'You must pay "all" costs (100%).', ...rest },
      { quote: 'You must pay some costs.', ...rest },
      { quote: 'pay', ...rest },
      { quote: '', ...rest },
    ]);
    expect(findings).toHaveLength(1);
    expect(dropped).toBe(3);
  });

  it('come with a cost that is known beforehand', () => {
    expect(highestCost(paragraphs)).toBeGreaterThan(0.3);
    expect(highestCost(toParagraphs('word '.repeat(80_000)))).toBeLessThan(1);
  });
});

describe('files', () => {
  it('joins the lines of a PDF into paragraphs', () => {
    const line = (text: string, y: number) => ({ text, x: 0, y, height: 10 });
    expect(
      joinLines([
        line('The tenant shall main-', 700),
        line('tain the garden and', 688),
        line('the ', 676),
        line('fence.', 676),
        line('2. Rent is due monthly.', 664),
        line('New paragraph.', 630),
        line('Next column.', 700),
      ]),
    ).toBe(
      'The tenant shall maintain the garden and the fence.\n2. Rent is due monthly.\nNew paragraph.\nNext column.',
    );
  });

  it('explains why a file cannot be read', async () => {
    await expect(readFile(new File(['x'], 'photo.png', { type: 'image/png' }))).rejects.toThrow(
      'Only PDF',
    );
    await expect(readFile(new File(['  '], 'empty.txt'))).rejects.toThrow('No text was found');
    await expect(readFile(new File(['not a zip'], 'broken.docx'))).rejects.toThrow('damaged');
  });
});

describe('pictures and layers', () => {
  it('cuts a paragraph so that findings may overlap', () => {
    const finding = (start: number, end: number) =>
      ({ start, end, id: `${start}` }) as Parameters<typeof cut>[1][number];
    const pieces = cut(20, [finding(2, 10), finding(5, 15)]);
    expect(pieces.map((p) => [p.start, p.end, p.findings.length])).toEqual([
      [0, 2, 0],
      [2, 5, 1],
      [5, 10, 2],
      [10, 15, 1],
      [15, 20, 0],
    ]);
  });

  it('puts every character on exactly one line', () => {
    const reading = read(`${'word '.repeat(60)}\n${'x'.repeat(200)}`, model);
    const { rows } = layOut(reading);
    for (const [i, { text }] of reading.paragraphs.entries()) {
      const lines = rows.filter((row) => row.paragraph === i);
      const printed = lines.map((row) => text.slice(row.start, row.end)).join('');
      expect(printed.replaceAll(' ', '')).toBe(text.replaceAll(' ', ''));
    }
    expect(paragraphAt(reading, 0)).toBe(0);
    expect(paragraphAt(reading, 1)).toBe(1);
  });
});

describe('long and strange text', () => {
  it.each([
    ['no full stop', 'you may not assign transfer the right of any '.repeat(12_000)],
    ['one long word', 'a'.repeat(500_000)],
    [
      'many contracts',
      EXAMPLES.map((e) => e.text)
        .join('\n')
        .repeat(40),
    ],
  ])('is read in reasonable time: %s', (_, text) => {
    const start = performance.now();
    const { paragraphs } = read(text, model);
    expect(performance.now() - start).toBeLessThan(6000);
    expect(paragraphs.reduce((sum, p) => sum + p.text.length, 0)).toBeLessThanOrEqual(
      MOST_CHARACTERS,
    );
  });
});
