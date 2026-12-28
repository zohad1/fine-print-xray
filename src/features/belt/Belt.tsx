import { type ReactNode, useRef } from 'react';
import { EXAMPLES } from '../../examples/examples.ts';
import Plate from '../plate/Plate.tsx';
import { NOTHING, useSession } from '../store.ts';
import styles from './Belt.module.css';

/** Contracts waiting to go through the scanner. The visitor's own comes first. */
export default function Belt({ onPaste }: { onPaste: () => void }) {
  const { examples, example, title, isReading, problem, openExample, openFile } = useSession();
  const input = useRef<HTMLInputElement>(null);
  const isOwn = title !== '' && example === null;
  return (
    <section className={styles.belt} aria-label="Contracts">
      <div className={styles.own} data-open={isOwn || undefined}>
        <Case isEmpty>
          <strong>{isReading ? 'Reading…' : isOwn ? title : 'Your contract'}</strong>
          <button type="button" className={styles.choose} onClick={() => input.current?.click()}>
            Choose a file
          </button>
          <button type="button" className={styles.paste} onClick={onPaste}>
            or paste the text
          </button>
          <small>PDF, Word or text. It stays on this device.</small>
        </Case>
        <input
          ref={input}
          type="file"
          hidden
          accept=".pdf,.docx,.txt,.md"
          aria-label="Contract file"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void openFile(file);
          }}
        />
      </div>
      <ul className={styles.bags}>
        {EXAMPLES.map(({ id, title: name }) => (
          <li key={id}>
            <button
              type="button"
              className={styles.bag}
              aria-pressed={example === id}
              onClick={() => openExample(id)}
            >
              <Case>
                <Plate className={styles.picture} reading={examples[id] ?? NOTHING} />
              </Case>
              <span>{name}</span>
            </button>
          </li>
        ))}
      </ul>
      {problem && (
        <p className={styles.problem} role="alert">
          {problem}
        </p>
      )}
    </section>
  );
}

/** A suitcase, as the scanner shows it: only its frame and handle. */
function Case({ children, isEmpty }: { children: ReactNode; isEmpty?: boolean }) {
  return (
    <span className={styles.case} data-empty={isEmpty || undefined}>
      <span className={styles.handle} />
      <span className={styles.inside}>{children}</span>
    </span>
  );
}
