import { type Paragraph, toParagraphs } from './document.ts';
import { type Group, KINDS, type Kind, type KindId } from './kinds.ts';
import type { Model } from './model.ts';
import rules from './rules.json' with { type: 'json' };

/** Something worth reading twice. `start` and `end` give the exact words in the paragraph. */
export interface Finding extends Kind {
  id: string;
  paragraph: number;
  start: number;
  end: number;
  /** The trained model, a written rule, or Claude with the visitor's own key. */
  source: 'model' | 'rule' | 'claude';
}

const RULES = rules.map(({ id, pattern, not }) => ({
  id: id as KindId,
  pattern: new RegExp(pattern, 'i'),
  exception: not ? new RegExp(not, 'i') : null,
}));

/** Shorter sentences are headings, and a heading alone does nothing. */
const FEWEST_WORDS = 5;

export function rulesOf(sentence: string): KindId[] {
  return RULES.filter(
    ({ pattern, exception }) => pattern.test(sentence) && !exception?.test(sentence),
  ).map(({ id }) => id);
}

export function detect(paragraphs: Paragraph[], model: Model): Finding[] {
  return paragraphs.flatMap(({ sentences }, paragraph) =>
    sentences.flatMap(({ start, end, text }) => {
      if (text.split(/\s+/).length < FEWEST_WORDS) return [];
      const kinds: [KindId, Finding['source']][] = [
        ...model.labelsOf(text).map((id): [KindId, 'model'] => [id as KindId, 'model']),
        ...rulesOf(text).map((id): [KindId, 'rule'] => [id, 'rule']),
      ];
      return kinds.map(([kind, source]) => ({
        ...KINDS[kind],
        id: `${paragraph}:${start}:${kind}`,
        paragraph,
        start,
        end,
        source,
      }));
    }),
  );
}

export interface Reading {
  paragraphs: Paragraph[];
  findings: Finding[];
}

export function read(text: string, model: Model): Reading {
  const paragraphs = toParagraphs(text);
  return { paragraphs, findings: detect(paragraphs, model) };
}

export function countByGroup(findings: Finding[]): Record<Group, number> {
  const counts = { money: 0, rights: 0, control: 0 };
  for (const { group } of findings) counts[group] += 1;
  return counts;
}
