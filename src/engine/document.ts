export interface Sentence {
  /** Position in the paragraph. */
  start: number;
  end: number;
  text: string;
}

export interface Paragraph {
  text: string;
  sentences: Sentence[];
}

/** The longest text that is read. About 100 dense pages. */
export const MOST_CHARACTERS = 400_000;

const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });

/** Cuts plain text into paragraphs and sentences without changing a word. */
export function toParagraphs(text: string): Paragraph[] {
  return text
    .slice(0, MOST_CHARACTERS)
    .replace(/\r\n?/g, '\n')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((paragraph) => ({ text: paragraph, sentences: toSentences(paragraph) }));
}

function toSentences(paragraph: string): Sentence[] {
  const sentences: Sentence[] = [];
  let start = 0;
  for (const { segment, index } of segmenter.segment(paragraph)) {
    const end = index + segment.length;
    const text = paragraph.slice(start, end).trim();
    // "No. 5" and "e.g. a" are not the end of a sentence.
    if (/(\b(no|nos|sec|art|inc|ltd|co|e\.g|i\.e|etc|vs)|^\(?[\da-z]{1,3})\.$/i.test(text))
      continue;
    if (text) {
      const from = paragraph.indexOf(text, start);
      sentences.push({ start: from, end: from + text.length, text });
    }
    start = end;
  }
  const rest = paragraph.slice(start).trim();
  if (rest) {
    const from = paragraph.indexOf(rest, start);
    sentences.push({ start: from, end: from + rest.length, text: rest });
  }
  return sentences;
}
