/** @vitest-environment jsdom */
import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SourceChanges } from './source-changes';

afterEach(cleanup);

function review(before: string, after: string, draft = false) {
  const view = render(<SourceChanges before={before} after={after} draft={draft} />);
  const dialog = view.container.querySelector('dialog')!;
  // jsdom has no dialog API. Cross-browser tests cover the actual modal and focus handling.
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; dialog.dispatchEvent(new Event('close')); };
  expect(dialog.querySelector('pre')).toBeNull();
  fireEvent.click(view.getByRole('button', { name: 'Review changes' }));
  expect(dialog.open).toBe(true);
  return dialog;
}

describe('SourceChanges', () => {
  it('isolates changed words and treats HTML as text', () => {
    const dialog = review('<p>Hello</p>\r\n<h1>One</h1>', '<p>Hello</p>\n<h1>Two</h1>', true);
    expect(dialog.textContent).toContain('your draft');
    expect(dialog.textContent).toContain('Line endings also changed');
    expect(dialog.textContent).not.toContain('Hello');
    expect(dialog.textContent).toContain('Removed · line 2');
    expect(dialog.querySelector('h1')).toBeNull();
    expect([...dialog.querySelectorAll('mark')].map((item) => item.textContent)).toEqual(['One', 'Two']);
    fireEvent.click(dialog.querySelector('button')!);
    expect(dialog.open).toBe(false);
    expect(dialog.querySelector('pre')).toBeNull();
  });

  it('tracks old and new line numbers when edits are separated', () => {
    const dialog = review('old\nkeep\nlast\n', 'first\nsecond\nkeep\n');
    expect(dialog.textContent).toContain('Added · lines 1–2');
    expect(dialog.textContent).toContain('Removed · line 3');
    expect(dialog.textContent).not.toContain('keep');
    expect(dialog.textContent).toContain('last');
  });

  it('explains a line-ending-only edit', () => {
    expect(review('one\r\ntwo', 'one\ntwo').textContent).toContain('Only line endings changed');
  });

  it.each([['a'.repeat(1_000_001)], ['a'.repeat(60_001)], ['b\n'.repeat(405)]])(
    'bounds work and visible changes for large inputs %#', (input) => {
      const dialog = review('before', input);
      expect(dialog.textContent).toContain('too large');
      expect(dialog.querySelector('pre')).toBeNull();
    }
  );
});
