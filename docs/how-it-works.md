# How it works

A walk through the project in the order a contract travels, with the reason behind each choice.

## 1. From file to text

- **PDF:** a PDF has no paragraphs, only pieces of text with positions. `joinLines` puts them back together using the gaps between lines, clause numbers, and words split at the end of a line.
- **Word:** a `.docx` file is a zip of XML. Only the main document is unpacked, and its size is checked first, because a tiny zip can hold gigabytes.
- **Scans:** a photo has no text. The site says so instead of showing an empty result.

## 2. From text to sentences

The browser's own `Intl.Segmenter` finds sentences. A few lines of code correct it for contracts, where "Sec. 4" is not the end of a sentence. Every sentence keeps its position, so the original words are never changed.

## 3. The model

Each sentence becomes a list of short word runs ("at any time") and letter runs inside words ("termi"). Each gets a weight that is higher when it is frequent here and rare elsewhere (TF-IDF). For each kind of clause, the model multiplies these by learned weights and adds them up. Above zero means found.

**Why not something larger?** On this benchmark, large language encoders score about one point higher in micro F1 and need hundreds of megabytes. This one needs 0.2 MB and reads a contract in about 10 milliseconds. The [decision record](adr/0001-detect-clauses-in-the-browser.md) has the table.

**How is it so small?** Only the 3,000 strongest features for each kind are kept, and weights are stored as whole numbers from -127 to 127.

**How do Python and TypeScript stay the same?** Python writes test sentences with their scores, and a test compares them with the browser's. It found a real bug on its first run: during training, scikit-learn ignored how often a run was repeated. After the fix, macro F1 rose from 78.6 to 79.6.

## 4. The rules

Leases and job offers have clauses that the training data lacks. Those use regular expressions, which are easy to write and easy to get wrong. The first version was run on 130,619 real sentences. Reading the matches showed "late fee" firing on "unpaid sums", and "you cover their costs" firing when the company was the one paying. The corrected matches are saved with a verdict, so a later change that breaks a good one fails a test.

## 5. Reading with Claude

This is optional and uses the visitor's own key, which is kept only for that one request.

- **Invented quotes:** a language model can quote words that are not there. Every quote is searched for in the contract, and only spaces and the shape of quotation marks may differ. If it is not found, it is dropped, and the page says how many were.
- **Instructions hidden in a contract:** the text is marked as something to read, not to follow. The answer must fit a fixed form and is shown as plain text, so the worst result is a wrong note.
- **Cost:** the highest possible price is shown before sending.

The browser tests use a stand-in for Anthropic's server, so this path has not been tried with a real key.

## 6. Showing it

The colours are drawn with "multiply" in the X-ray, as light through film. A clause with two problems is darker without any extra code. The text itself uses real `<mark>` elements and headings, so a screen reader gets the same content.

## Questions worth asking about this project

- *Does it say what is legal?* No. That depends on the country and the case. It points at clauses and suggests a question.
- *What does it miss?* About one in six of the eight learned kinds, and any rule worded in an unusual way.
- *What would improve it most?* Labelled leases and job offers. More of the same data would help less.
