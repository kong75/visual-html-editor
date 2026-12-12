import assert from 'node:assert/strict';
import test from 'node:test';
import { markdownLinks } from './markdown-links.mjs';

test('keeps local fragments, including links to missing headings, and skips external URLs', () => {
  const { links, headings } = markdownLinks('# About\n[Contribute](#contributing) [Go](./Guide%20A.md#step-1) [Web](https://example.org/#go)');
  assert.deepEqual(links, [
    { link: '#contributing', target: '', fragment: 'contributing' },
    { link: './Guide%20A.md#step-1', target: './Guide A.md', fragment: 'step-1' }
  ]);
  assert.equal(headings.has(links[0].fragment), false);
});

test('handles duplicate and formatted headings and ignores fenced examples', () => {
  const { links, headings } = markdownLinks('## Use `React`!\n## Use React\n```md\n# Example\n[Ignored](#oops)\n```\n## Café');
  assert.deepEqual([...headings], ['use-react', 'use-react-1', 'café']);
  assert.deepEqual(links, []);
});
