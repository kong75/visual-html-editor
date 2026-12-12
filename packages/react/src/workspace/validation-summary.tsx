import React, { useId, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import type { SourceRange, ValidationIssue } from '@visual-html/core';

interface ValidationSummaryProps {
  issues: readonly ValidationIssue[];
  sourcePending: boolean;
  showSource?: (range: SourceRange) => void;
}

export function ValidationSummary({ issues, sourcePending, showSource }: ValidationSummaryProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(30);
  if (!issues.length) {
    return <span className="vhe-status__validation"><Check size={12} aria-hidden="true" />0 validation issues</span>;
  }
  const occurrences = new Map<string, number>();
  const issueKey = (issue: ValidationIssue) => {
    const key = `${issue.code}-${issue.nodeKey}-${issue.range?.start}-${issue.message}`;
    const count = (occurrences.get(key) ?? 0) + 1;
    occurrences.set(key, count);
    return `${key}-${count}`;
  };
  return (
    <>
      <button type="button" className="vhe-status__validation" aria-haspopup="dialog" onClick={() => {
        setLimit(30);
        setOpen(true);
        dialog.current?.showModal();
      }}>
        {issues.length} validation issue{issues.length === 1 ? '' : 's'}
      </button>
      <dialog ref={dialog} className="vhe-issues" aria-labelledby={title} onClose={() => setOpen(false)}>
        <header>
          <h2 id={title}>Review HTML</h2>
          <button type="button" className="vhe-button" onClick={() => dialog.current?.close()}>Close</button>
        </header>
        {open && (
          <>
            {sourcePending && <p>These issues apply to the last applied HTML. Apply your draft to check it again.</p>}
            <ol>
              {issues.slice(0, limit).map((issue) => (
                <li key={issueKey(issue)}>
                  <strong>{issue.severity === 'blocking' ? 'Blocks export' : issue.severity}</strong>
                  <p>{issue.message}</p>
                  {showSource && issue.range && !sourcePending && (
                    <button type="button" className="vhe-button" onClick={() => {
                      dialog.current?.close();
                      if (issue.range) showSource(issue.range);
                    }}>Show in source</button>
                  )}
                </li>
              ))}
            </ol>
            {limit < issues.length && <button type="button" className="vhe-button" onClick={() => setLimit(limit + 30)}>Show more issues</button>}
          </>
        )}
      </dialog>
    </>
  );
}
