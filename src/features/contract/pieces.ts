import type { Finding } from '../../engine/detect.ts';

export interface Piece {
  start: number;
  end: number;
  findings: Finding[];
}

/** Cuts a paragraph wherever a finding starts or ends, so that findings can overlap. */
export function cut(length: number, findings: Finding[]): Piece[] {
  const cuts = new Set([0, length]);
  for (const { start, end } of findings) cuts.add(start).add(end);
  const places = [...cuts].sort((a, b) => a - b);
  return places.slice(0, -1).map((start, i) => {
    const end = places[i + 1] ?? length;
    return { start, end, findings: findings.filter((f) => f.start < end && f.end > start) };
  });
}
