import { describe, expect, it } from 'vitest';

import { readMessageBlocks, readMessageParts } from '../../harness/hand-tests/message-text.domain';

describe('the text of a stream on the hand test page', () => {
  it('splits into headings, paragraphs, lists, quotes, code, and tables', () => {
    const text = [
      '# The plan',
      'First line',
      'second line',
      '',
      '- A folder',
      '  with songs',
      '- A file',
      '',
      '3. Third',
      '4. Fourth',
      '',
      '> A rule',
      '```ts',
      '- not a list',
      '',
      'const a = 1;',
      '```',
      '| Name | Size |',
      '| ---- | ---- |',
      '',
      '```npm run one-line```',
    ].join('\n');

    const blocks = readMessageBlocks(text);

    expect(blocks).toEqual([
      { kind: 'heading', text: 'The plan' },
      { kind: 'paragraph', text: 'First line\nsecond line' },
      { kind: 'bullets', items: ['A folder\nwith songs', 'A file'] },
      { kind: 'numbers', items: ['Third', 'Fourth'], start: 3 },
      { kind: 'quote', text: 'A rule' },
      { kind: 'code', text: '- not a list\n\nconst a = 1;' },
      { kind: 'code', text: '| Name | Size |\n| ---- | ---- |' },
      { kind: 'paragraph', text: '```npm run one-line```' },
    ]);
  });

  it('marks bold text, code, and web links inside a line, and keeps every other link as text', () => {
    const text = [
      'Use **A**, `b`, [the page](https://example.com/a),',
      'https://example.com/b. [Not](javascript:x)',
    ].join(' ');

    const parts = readMessageParts(text);

    expect(parts).toEqual([
      { kind: 'text', text: 'Use ' },
      { kind: 'bold', text: 'A' },
      { kind: 'text', text: ', ' },
      { kind: 'code', text: 'b' },
      { kind: 'text', text: ', ' },
      { kind: 'link', text: 'the page', address: 'https://example.com/a' },
      { kind: 'text', text: ', ' },
      { kind: 'link', text: 'https://example.com/b', address: 'https://example.com/b' },
      { kind: 'text', text: '. [Not](javascript:x)' },
    ]);
  });
});
