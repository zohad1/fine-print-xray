import { useState } from 'react';
import { countByGroup } from '../../engine/detect.ts';
import { GROUPS, type Group } from '../../engine/kinds.ts';
import { useSession } from '../store.ts';
import styles from './Summary.module.css';

/** How many clauses need a second look, and what they do. The colours can be switched off. */
export default function Summary({ onAskClaude }: { onAskClaude: () => void }) {
  const { reading, title, hidden, dropped, toggle } = useSession();
  const { findings, paragraphs } = reading;
  const counts = countByGroup(findings);
  const places = new Set(findings.map(({ paragraph, start }) => `${paragraph}:${start}`)).size;
  const words = paragraphs.reduce((sum, { text }) => sum + text.split(/\s+/).length, 0);
  const fromClaude = findings.filter(({ source }) => source === 'claude').length;

  return (
    <section className={styles.summary} aria-label="Summary">
      <h2 aria-live="polite">
        {places === 0
          ? 'Nothing lit up'
          : `${places} ${places === 1 ? 'line' : 'lines'} to read twice`}
      </h2>
      <p className={styles.about}>
        {title}, {words.toLocaleString('en')} words.{' '}
        {places === 0
          ? 'That does not make it safe. This reads English, and it knows 26 kinds of clause.'
          : 'This is not legal advice. It misses some clauses and marks some harmless ones, so read the rest too.'}
      </p>
      <ul className={styles.groups}>
        {(Object.keys(GROUPS) as Group[]).map((group) => (
          <li key={group}>
            <button
              type="button"
              data-group={group}
              aria-pressed={!hidden.has(group)}
              onClick={() => toggle(group)}
            >
              <b>{counts[group]}</b>
              {GROUPS[group]}
            </button>
          </li>
        ))}
      </ul>
      <div className={styles.actions}>
        {places > 0 && <CopyQuestions />}
        <button type="button" onClick={onAskClaude}>
          Read deeper with Claude
        </button>
      </div>
      {dropped !== null && (
        <p className={styles.claude} role="status">
          Claude added {fromClaude}.{' '}
          {dropped > 0 && `${dropped} more were left out, because the quote was not in the text.`}
        </p>
      )}
    </section>
  );
}

function CopyQuestions() {
  const reading = useSession((state) => state.reading);
  const [message, setMessage] = useState('Copy the questions');
  const copy = async () => {
    const lines = reading.findings.map(({ paragraph, start, end, ask }) => {
      const quote = reading.paragraphs[paragraph]?.text.slice(start, end);
      return `“${quote}”\n${ask}`;
    });
    try {
      await navigator.clipboard.writeText(lines.join('\n\n'));
      setMessage('Copied');
    } catch {
      setMessage('Your browser did not allow it');
    }
    setTimeout(() => setMessage('Copy the questions'), 2500);
  };
  return (
    <button type="button" onClick={copy}>
      <span aria-live="polite">{message}</span>
    </button>
  );
}
