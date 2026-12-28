import { useEffect, useRef, useState } from 'react';
import styles from './App.module.css';
import Belt from './features/belt/Belt.tsx';
import Contract from './features/contract/Contract.tsx';
import AboutDialog from './features/dialogs/AboutDialog.tsx';
import ClaudeDialog from './features/dialogs/ClaudeDialog.tsx';
import PasteDialog from './features/dialogs/PasteDialog.tsx';
import { useSession } from './features/store.ts';
import Summary from './features/summary/Summary.tsx';

export default function App() {
  const { start, scan } = useSession();
  const about = useRef<HTMLDialogElement>(null);
  const paste = useRef<HTMLDialogElement>(null);
  const claude = useRef<HTMLDialogElement>(null);
  useEffect(() => void start(), [start]);
  const isDropping = useDrop();

  return (
    <>
      <header className={styles.header}>
        <h1>Fine Print X-Ray</h1>
        <p>See what a contract is hiding in the small print, before you sign it.</p>
        <button type="button" onClick={() => about.current?.showModal()}>
          How far to trust this
        </button>
      </header>
      <main>
        <Belt onPaste={() => paste.current?.showModal()} />
        {scan > 0 && (
          <div className={styles.result}>
            <Summary onAskClaude={() => claude.current?.showModal()} />
            <Contract />
          </div>
        )}
      </main>
      <PasteDialog ref={paste} />
      <ClaudeDialog ref={claude} />
      <AboutDialog ref={about} />
      {isDropping && <div className={styles.drop}>Drop it anywhere</div>}
    </>
  );
}

/** The whole page accepts a file. */
function useDrop(): boolean {
  const [isDropping, setIsDropping] = useState(false);
  useEffect(() => {
    const over = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes('Files')) return;
      event.preventDefault();
      setIsDropping(true);
    };
    const leave = (event: DragEvent) => {
      if (!event.relatedTarget) setIsDropping(false);
    };
    const drop = (event: DragEvent) => {
      event.preventDefault();
      setIsDropping(false);
      const file = event.dataTransfer?.files[0];
      if (file) void useSession.getState().openFile(file);
    };
    document.addEventListener('dragover', over);
    document.addEventListener('dragleave', leave);
    document.addEventListener('drop', drop);
    return () => {
      document.removeEventListener('dragover', over);
      document.removeEventListener('dragleave', leave);
      document.removeEventListener('drop', drop);
    };
  }, []);
  return isDropping;
}
