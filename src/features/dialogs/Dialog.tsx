import type { ReactNode, RefObject } from 'react';
import styles from './Dialog.module.css';

export type DialogRef = RefObject<HTMLDialogElement | null>;

export default function Dialog({
  ref,
  title,
  children,
}: {
  ref: DialogRef;
  title: string;
  children: ReactNode;
}) {
  return (
    <dialog ref={ref} className={styles.dialog} aria-label={title}>
      <header>
        <h2>{title}</h2>
        <button type="button" aria-label="Close" onClick={() => ref.current?.close()}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="m5 5 14 14M19 5 5 19" fill="none" stroke="currentColor" strokeWidth="2.4" />
          </svg>
        </button>
      </header>
      {children}
    </dialog>
  );
}
