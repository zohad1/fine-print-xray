import { type CSSProperties, type MouseEvent, useMemo, useRef } from 'react';
import type { Finding } from '../../engine/detect.ts';
import { GROUPS } from '../../engine/kinds.ts';
import { layOut, paragraphAt } from '../plate/draw.ts';
import Plate from '../plate/Plate.tsx';
import { useSession } from '../store.ts';
import styles from './Contract.module.css';
import { cut } from './pieces.ts';

/** How long the scanner needs for a whole contract, in seconds. */
const SCAN = 1.5;
/** Height of one line of the X-ray, and of its frame, in pixels. */
const LINE = 7.6;
const FRAME = 38;

export default function Contract() {
  const { reading, hidden, scan } = useSession();
  const { paragraphs, findings } = reading;
  const shown = useMemo(
    () => findings.filter(({ group }) => !hidden.has(group)),
    [findings, hidden],
  );
  const byParagraph = useMemo(() => Map.groupBy(shown, ({ paragraph }) => paragraph), [shown]);

  const text = useRef<HTMLElement>(null);
  const height = useMemo(() => layOut(reading).height * LINE + FRAME, [reading]);

  const jump = (event: MouseEvent<HTMLElement>) => {
    const { top, height: tall } = event.currentTarget.getBoundingClientRect();
    const share = (event.clientY - top - FRAME / 2) / (tall - FRAME);
    const row = text.current?.children[paragraphAt(reading, share)];
    row?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className={styles.contract}>
      <div className={styles.side}>
        {/* A shortcut for the mouse. The contract beside it says the same to everyone. */}
        <button
          key={scan}
          type="button"
          className={styles.plate}
          style={{ maxHeight: height }}
          tabIndex={-1}
          aria-hidden="true"
          title="Go to this part"
          onClick={jump}
        >
          <Plate className={styles.picture} reading={reading} hidden={hidden} />
          <span className={styles.beam} />
        </button>
      </div>
      <article key={scan} ref={text} className={styles.text} aria-label="Contract">
        {paragraphs.map(({ text }, i) => {
          const here = byParagraph.get(i) ?? [];
          const delay = { '--delay': `${(i / paragraphs.length) * SCAN}s` } as CSSProperties;
          return (
            <div
              key={i}
              className={styles.row}
              style={delay}
              data-lit={here.length > 0 || undefined}
            >
              <p>
                {cut(text.length, here).map((piece) => (
                  <Print key={piece.start} text={text} piece={piece} />
                ))}
              </p>
              {here.length > 0 && <Notes findings={here} />}
            </div>
          );
        })}
      </article>
    </div>
  );
}

function Print({ text, piece }: { text: string; piece: ReturnType<typeof cut>[number] }) {
  const words = text.slice(piece.start, piece.end);
  if (piece.findings.length === 0) return words;
  // One layer of colour for each finding. Two of them together look denser, as on a real scanner.
  const layers = [...new Set(piece.findings.map(({ group }) => group))].map(
    (group) => `linear-gradient(rgb(var(--${group}) / 0.42) 0 0)`,
  );
  return (
    <mark
      className={styles.mark}
      style={{ backgroundImage: layers.join(', ') }}
      data-group={piece.findings[0]?.group}
    >
      {words}
    </mark>
  );
}

function Notes({ findings }: { findings: Finding[] }) {
  return (
    <ul className={styles.notes}>
      {findings.map(({ id, group, title, means, ask, source }) => (
        <li key={id} data-group={group}>
          <h3>{title}</h3>
          <p>
            {means}
            {source === 'claude' && <small> Found by Claude.</small>}
          </p>
          <p className={styles.ask}>
            <span className="visually-hidden">{GROUPS[group]}. Ask: </span>
            {ask}
          </p>
        </li>
      ))}
    </ul>
  );
}
