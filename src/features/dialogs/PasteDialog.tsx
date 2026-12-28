import { useSession } from '../store.ts';
import Dialog, { type DialogRef } from './Dialog.tsx';

export default function PasteDialog({ ref }: { ref: DialogRef }) {
  const openText = useSession((state) => state.openText);
  return (
    <Dialog ref={ref} title="Paste a contract">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const text = String(new FormData(event.currentTarget).get('text') ?? '');
          event.currentTarget.reset();
          ref.current?.close();
          void openText(text, 'Your text');
        }}
      >
        <label>
          Text
          <textarea name="text" required />
        </label>
        <button type="submit">Scan it</button>
      </form>
    </Dialog>
  );
}
