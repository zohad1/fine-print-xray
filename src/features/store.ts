import { create } from 'zustand';
import { type Finding, type Reading, read } from '../engine/detect.ts';
import type { Group } from '../engine/kinds.ts';
import { Model, type ModelFile } from '../engine/model.ts';
import { EXAMPLES } from '../examples/examples.ts';
import { readFile, UnreadableFile } from '../reading/files.ts';

export const NOTHING: Reading = { paragraphs: [], findings: [] };

interface Session {
  /** The sample contracts, read once so that their pictures can be drawn. */
  examples: Record<string, Reading>;
  title: string;
  example: string | null;
  reading: Reading;
  /** Grows with every new contract, to play the scan again. */
  scan: number;
  /** Groups the reader has switched off. */
  hidden: Set<Group>;
  isReading: boolean;
  problem: string | null;
  /** How many quotes from Claude were not in the contract. `null` before it was asked. */
  dropped: number | null;

  start: () => Promise<void>;
  openExample: (id: string) => void;
  openText: (text: string, title: string) => Promise<void>;
  openFile: (file: File) => Promise<void>;
  addFromClaude: (findings: Finding[], dropped: number, scan: number) => void;
  toggle: (group: Group) => void;
}

let loading: Promise<Model> | undefined;
const loadModel = () => {
  loading ??= import('../engine/model.json').then(
    ({ default: file }) => new Model(file as ModelFile),
  );
  return loading;
};

export const useSession = create<Session>((set, get) => {
  const show = (reading: Reading, title: string, example: string | null) =>
    set((state) => ({
      reading,
      title,
      example,
      scan: state.scan + 1,
      hidden: new Set(),
      isReading: false,
      problem: null,
      dropped: null,
    }));

  return {
    examples: {},
    title: '',
    example: null,
    reading: NOTHING,
    scan: 0,
    hidden: new Set(),
    isReading: false,
    problem: null,
    dropped: null,

    start: async () => {
      const model = await loadModel();
      const examples = Object.fromEntries(EXAMPLES.map(({ id, text }) => [id, read(text, model)]));
      set({ examples });
      if (get().scan === 0) get().openExample(EXAMPLES[0].id);
    },

    openExample: (id) => {
      const reading = get().examples[id];
      const title = EXAMPLES.find((example) => example.id === id)?.title;
      if (reading && title) show(reading, title, id);
    },

    openText: async (text, title) => show(read(text, await loadModel()), title, null),

    openFile: async (file) => {
      set({ isReading: true, problem: null });
      try {
        await get().openText(await readFile(file), file.name);
      } catch (error) {
        const problem =
          error instanceof UnreadableFile ? error.message : 'This file could not be read.';
        set({ isReading: false, problem });
      }
    },

    addFromClaude: (found, dropped, scan) => {
      const { reading, scan: current } = get();
      if (scan !== current) return; // Another contract was opened meanwhile.
      const own = reading.findings.filter(({ source }) => source !== 'claude');
      const findings = [...own, ...found].sort(
        (a, b) => a.paragraph - b.paragraph || a.start - b.start,
      );
      set({ reading: { ...reading, findings }, dropped });
    },

    toggle: (group) => {
      const hidden = new Set(get().hidden);
      if (!hidden.delete(group)) hidden.add(group);
      set({ hidden });
    },
  };
});
