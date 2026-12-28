/** Reads the text of a file on the visitor's own device. Nothing is uploaded. */

export class UnreadableFile extends Error {}

const MOST_BYTES = 25_000_000;

export async function readFile(file: File): Promise<string> {
  if (file.size > MOST_BYTES) throw new UnreadableFile('This file is larger than 25 MB.');
  const name = file.name.toLowerCase();
  const text = name.endsWith('.pdf')
    ? await readPdf(file)
    : name.endsWith('.docx')
      ? await readDocx(file)
      : /\.(txt|md|text)$/.test(name) || file.type.startsWith('text/')
        ? await file.text()
        : null;
  if (text === null) {
    throw new UnreadableFile('Only PDF, Word (.docx) and text files can be read.');
  }
  if (!/\p{L}/u.test(text)) {
    throw new UnreadableFile(
      'No text was found. If this is a scan or a photo, copy the text out with your phone first.',
    );
  }
  return text;
}

interface Piece {
  text: string;
  x: number;
  y: number;
  height: number;
}

async function readPdf(file: File): Promise<string> {
  const pdf = await import('pdfjs-dist');
  pdf.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).href;
  const task = pdf.getDocument({ data: await file.arrayBuffer() });
  try {
    const document = await task.promise;
    const pages: string[] = [];
    for (let number = 1; number <= document.numPages; number++) {
      const page = await document.getPage(number);
      const { items } = await page.getTextContent();
      pages.push(
        joinLines(
          items.flatMap((item) =>
            'str' in item
              ? [
                  {
                    text: item.str,
                    x: item.transform[4],
                    y: item.transform[5],
                    height: item.height,
                  },
                ]
              : [],
          ),
        ),
      );
    }
    return pages.join('\n');
  } catch (error) {
    const isLocked = error instanceof Error && error.name === 'PasswordException';
    throw new UnreadableFile(
      isLocked ? 'This PDF is locked with a password.' : 'This PDF is damaged or cannot be read.',
    );
  } finally {
    await task.destroy();
  }
}

/** A PDF only knows where each piece of text is. This puts lines and paragraphs back together. */
export function joinLines(pieces: Piece[]): string {
  const lines: { text: string; y: number; height: number }[] = [];
  for (const { text, y, height } of pieces) {
    const line = lines.at(-1);
    if (line && Math.abs(line.y - y) < 2) {
      line.text += text;
      line.height = Math.max(line.height, height);
    } else if (text.trim()) {
      lines.push({ text, y, height });
    }
  }
  let result = '';
  lines.forEach((line, i) => {
    const before = lines[i - 1];
    if (before) {
      const gap = before.y - line.y;
      const isNewParagraph =
        gap > Math.max(before.height, line.height) * 1.75 ||
        gap < 0 ||
        // A numbered clause, or a full stop followed by a line that starts a new thought.
        /^\s*(\d+(\.\d+)*[.)]|\([a-z\d]{1,3}\)|[•–-])\s/i.test(line.text);
      if (isNewParagraph) result += '\n';
      // A word that was split at the end of a line becomes whole again.
      else if (/\p{L}[-‐]$/u.test(result) && /^\s*\p{Ll}/u.test(line.text)) {
        result = result.slice(0, -1);
      } else result += ' ';
    }
    result += line.text.trim();
  });
  return result;
}

async function readDocx(file: File): Promise<string> {
  const { strFromU8, unzipSync } = await import('fflate');
  try {
    const entries = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      // Checked before unpacking, so that a tiny file cannot fill the memory.
      filter: ({ name, originalSize }) =>
        name === 'word/document.xml' && originalSize < MOST_BYTES * 4,
    });
    const xml = entries['word/document.xml'];
    if (!xml) throw new Error('no document');
    return paragraphsOfWord(strFromU8(xml));
  } catch {
    throw new UnreadableFile('This Word file is damaged or cannot be read.');
  }
}

export function paragraphsOfWord(xml: string): string {
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  return [...document.getElementsByTagName('w:p')]
    .map((paragraph) =>
      [...paragraph.getElementsByTagName('*')]
        .map(({ tagName, textContent }) =>
          tagName === 'w:t' ? textContent : tagName === 'w:tab' || tagName === 'w:br' ? ' ' : '',
        )
        .join(''),
    )
    .join('\n');
}
