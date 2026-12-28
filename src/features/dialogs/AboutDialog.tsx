import report from '../../../model/report.json';
import Dialog, { type DialogRef } from './Dialog.tsx';

const percent = (share: number) => `${Math.round(share * 100)}%`;

export default function AboutDialog({ ref }: { ref: DialogRef }) {
  const { recall, precision } = report.any_label;
  return (
    <Dialog ref={ref} title="How far to trust this">
      <p>
        It is a reading aid. It does not know your country’s laws, and a clause it marks may be
        normal and fair. For something important, ask a lawyer or a free advice service.
      </p>
      <h3>How often it is right</h3>
      <p>
        Eight kinds of clause are found by a small model that learned from the terms of 50 online
        services, labelled by lawyers. On {report.sentences.toLocaleString('en')} sentences it had
        never seen, it found {percent(recall)} of those clauses, and {percent(precision)} of what it
        marked was right.
      </p>
      <p>
        Eighteen other kinds, such as deposits and extra hours, are found by written rules. They
        only recognise common wording.
      </p>
      <h3>What it cannot do</h3>
      <ul>
        <li>Read any language except English</li>
        <li>Read scans and photos, which contain no text</li>
        <li>Notice what a contract leaves out</li>
      </ul>
      <h3>Privacy</h3>
      <p>
        Contracts are read on your own device and are never uploaded, unless you ask Claude for a
        deeper reading.
      </p>
      <h3>Sources</h3>
      <p>
        UNFAIR-ToS by Marco Lippi and others, in the version of the LexGLUE benchmark, and CUAD by
        The Atticus Project. Both CC BY 4.0. The sample contracts are made up.
      </p>
    </Dialog>
  );
}
