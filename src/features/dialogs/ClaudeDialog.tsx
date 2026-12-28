import { useEffect, useRef, useState } from 'react';
import { highestCost, ReadingFailed, readWithClaude } from '../../engine/claude.ts';
import { useSession } from '../store.ts';
import styles from './Dialog.module.css';
import Dialog, { type DialogRef } from './Dialog.tsx';

/** The key lives in the form and in one request. It is never saved. */
export default function ClaudeDialog({ ref }: { ref: DialogRef }) {
  const { reading, scan, addFromClaude } = useSession();
  const [isWaiting, setIsWaiting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);

  const ask = async (key: string) => {
    const controller = new AbortController();
    running.current = controller;
    setIsWaiting(true);
    setProblem(null);
    try {
      const { findings, dropped } = await readWithClaude(
        reading.paragraphs,
        key,
        controller.signal,
      );
      addFromClaude(findings, dropped, scan);
      ref.current?.close();
    } catch (error) {
      setProblem(error instanceof ReadingFailed ? error.message : 'Something went wrong.');
    } finally {
      setIsWaiting(false);
    }
  };

  return (
    <Dialog ref={ref} title="Read deeper with Claude">
      <p>
        Claude can notice unusual clauses that are not on this site’s list. Everything it quotes is
        checked against your contract, and dropped if the words are not there.
      </p>
      <p>
        This sends the contract to Anthropic with your own API key. It costs at most $
        {highestCost(reading.paragraphs).toFixed(2)}, billed to you by Anthropic. The key is not
        saved, so you will need it again next time.
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void ask(String(new FormData(event.currentTarget).get('key') ?? '').trim());
        }}
      >
        <label>
          Anthropic API key
          <input name="key" type="password" autoComplete="off" spellCheck={false} required />
        </label>
        {problem && (
          <p className={styles.problem} role="alert">
            {problem}
          </p>
        )}
        <button type="submit" disabled={isWaiting}>
          {isWaiting ? 'Reading, about a minute…' : 'Send and read'}
        </button>
        {isWaiting && (
          <button type="button" onClick={() => running.current?.abort()}>
            Stop
          </button>
        )}
      </form>
    </Dialog>
  );
}
