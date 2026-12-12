import React, { useId, useMemo, useRef, useState } from 'react';
import { diffLines, diffWordsWithSpace, type Change } from 'diff';
import { FileDiff } from 'lucide-react';

interface Comparison {
  before: string;
  after: string;
  draft: boolean;
}

// Compute only while the dialog is open. Bound both diff work and rendered output.
function compareLines(before: string, after: string) {
  if (before.length + after.length > 1_000_000) return;
  const parts = diffLines(before, after, { maxEditLength: 400, timeout: 80 });
  if (!parts) return;
  let oldLine = 1;
  let newLine = 1;
  let characters = 0;
  const rows = [];
  for (const [index, part] of parts.entries()) {
    if (part.added || part.removed) {
      characters += part.value.length;
      if (characters > 60_000) return;
      const number = part.added ? newLine : oldLine;
      const adjacent = parts[index + (part.added ? -1 : 1)];
      let words: Change[] | undefined;
      if (part.count === 1 && adjacent?.count === 1 &&
        (part.added ? adjacent.removed : adjacent.added) && part.value.length + adjacent.value.length < 4000) {
        const removed = part.removed ? part : adjacent;
        const added = part.added ? part : adjacent;
        words = diffWordsWithSpace(removed.value, added.value, { maxEditLength: 60 });
      }
      rows.push({ part, number, words });
    }
    if (!part.added) oldLine += part.count;
    if (!part.removed) newLine += part.count;
  }
  return rows;
}

function ChangedText({ part, words }: { part: Change; words?: Change[] }) {
  const text = words?.filter((word) => part.added ? !word.removed : !word.added);
  if (!text) return <>{part.value}</>;
  let offset = 0;
  return <>{text.map((word) => {
    offset += word.value.length;
    return word.added || word.removed ? <mark key={offset}>{word.value}</mark> : word.value;
  })}</>;
}

function ChangeList({ before, after }: Comparison) {
  const rows = useMemo(() => compareLines(before.replaceAll('\r\n', '\n'), after.replaceAll('\r\n', '\n')), [before, after]);
  const lineEndingsChanged = before.includes('\r\n') !== after.includes('\r\n');
  if (!rows) return <p>This comparison is too large to display. Review the complete HTML in Source.</p>;
  if (!rows.length) return <p>Only line endings changed.</p>;
  return (
    <div className="vhe-changes__list">
      {lineEndingsChanged && <div>Line endings also changed.</div>}
      {rows.map(({ part, number, words }) => {
        const end = number + part.count - 1;
        const label = part.added ? 'Added' : 'Removed';
        return (
          <div key={label + number} className={part.added ? 'vhe-changes__added' : 'vhe-changes__removed'}>
            <span>{label} · {part.count === 1 ? `line ${number}` : `lines ${number}–${end}`}</span>
            <pre><code><ChangedText part={part} words={words} /></code></pre>
          </div>
        );
      })}
    </div>
  );
}

export function SourceChanges({ before, after, draft }: Comparison) {
  const ref = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="vhe-changes__trigger" aria-haspopup="dialog"
        onClick={() => { setOpen(true); ref.current?.showModal(); }}>
        <FileDiff size={13} aria-hidden="true" /> Review changes
      </button>
      <dialog ref={ref} className="vhe-issues vhe-changes" aria-labelledby={title} onClose={() => setOpen(false)}>
        <header>
          <h2 id={title}>HTML changes</h2>
          <button className="vhe-button" type="button" onClick={() => ref.current?.close()}>Close</button>
        </header>
        <p>{draft ? 'Comparing your draft with the applied HTML.' : 'Changes since this document was loaded, imported or checkpointed.'}</p>
        {open && <ChangeList before={before} after={after} draft={draft} />}
      </dialog>
    </>
  );
}
