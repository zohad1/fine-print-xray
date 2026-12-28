import type { Reading } from '../../engine/detect.ts';
import type { Group } from '../../engine/kinds.ts';

/** The same numbers as in base.css. */
const COLOURS: Record<Group, string> = {
  money: '238 120 14',
  control: '20 146 78',
  rights: '26 86 190',
};
const PRINT = 'rgb(38 92 104 / 0.38)';
/** Characters on one line of the miniature page. */
const COLUMNS = 74;
const PARAGRAPH_GAP = 0.7;

export interface Row {
  paragraph: number;
  /** First and last character of the paragraph on this line. */
  start: number;
  end: number;
  /** Position from the top, in lines. */
  y: number;
}

/** Wraps the contract into lines, as if it were printed very small. */
export function layOut({ paragraphs }: Reading): { rows: Row[]; height: number } {
  const rows: Row[] = [];
  let y = 0;
  paragraphs.forEach(({ text }, paragraph) => {
    let start = 0;
    while (start < text.length) {
      let end = Math.min(text.length, start + COLUMNS);
      const space = text.lastIndexOf(' ', end);
      if (end < text.length && space > start) end = space;
      rows.push({ paragraph, start, end, y });
      start = text[end] === ' ' ? end + 1 : end;
      y += 1;
    }
    y += PARAGRAPH_GAP;
  });
  return { rows, height: y };
}

/** The paragraph at a share of the height, from 0 at the top to 1 at the bottom. */
export function paragraphAt(reading: Reading, share: number): number {
  const { rows, height } = layOut(reading);
  const line = Math.max(0, share) * height;
  return rows.findLast(({ y }) => y <= line)?.paragraph ?? 0;
}

/** Draws the contract as a scanner sees a bag: print is thin, and risky clauses are dense. */
export function drawPlate(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  reading: Reading,
  hidden: ReadonlySet<Group>,
): void {
  context.clearRect(0, 0, width, height);
  const { rows, height: lines } = layOut(reading);
  if (lines === 0) return;
  const step = Math.min(height / lines, width / 22);
  const unit = width / COLUMNS;

  context.fillStyle = PRINT;
  const stroke = Math.max(0.6, step * 0.36);
  for (const { paragraph, start, end, y } of rows) {
    const text = reading.paragraphs[paragraph]?.text.slice(start, end) ?? '';
    for (const word of text.matchAll(/\S+/g)) {
      context.fillRect(word.index * unit, y * step, word[0].length * unit - 0.4, stroke);
    }
  }

  context.globalCompositeOperation = 'multiply';
  for (const finding of reading.findings) {
    if (hidden.has(finding.group)) continue;
    context.fillStyle = `rgb(${COLOURS[finding.group]} / 0.5)`;
    context.strokeStyle = `rgb(${COLOURS[finding.group]} / 0.9)`;
    context.lineWidth = 0.8;
    for (const row of rows) {
      if (row.paragraph !== finding.paragraph) continue;
      const from = Math.max(row.start, finding.start);
      const to = Math.min(row.end, finding.end);
      if (from >= to) continue;
      context.beginPath();
      context.roundRect(
        (from - row.start) * unit - 1,
        row.y * step - step * 0.32,
        (to - from) * unit + 2,
        step * 0.98,
        Math.min(3, step * 0.4),
      );
      context.fill();
      context.stroke();
    }
  }
  context.globalCompositeOperation = 'source-over';
}
