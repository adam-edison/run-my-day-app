import { describe, expect, it } from 'vitest';

import { toNoteBlocks } from '../../src/task-notes/task-notes.helpers';

describe('where formatted task notes start in the Markdown', () => {
  it('finds where a heading, a list item, bold text, and a link start in the notes', () => {
    const notes = [
      '## Parts',
      '',
      '- Washer',
      '- **Wrench** for the nut',
      '',
      'Read the [sink manual](https://example.com/sink) first.',
    ].join('\n');

    const blocks = toNoteBlocks(notes);

    expect(blocks).toMatchObject([
      {
        type: 'heading',
        spans: [{ text: 'Parts', sourceOffset: 3, isSourceExact: true }],
        blocks: [
          {
            type: 'list',
            items: [
              [{ spans: [{ text: 'Washer', sourceOffset: 12, isSourceExact: true }] }],
              [
                {
                  spans: [
                    { text: '' },
                    { text: 'Wrench', sourceOffset: 23, isSourceExact: true },
                    { text: ' for the nut', sourceOffset: 31, isSourceExact: true },
                  ],
                },
              ],
            ],
          },
          {
            type: 'paragraph',
            spans: [
              { text: 'Read the ', sourceOffset: 45, isSourceExact: true },
              { text: 'sink manual', sourceOffset: 55, isSourceExact: true },
              { text: ' first.', sourceOffset: 93, isSourceExact: true },
            ],
          },
        ],
      },
    ]);
  });

  it('finds where a numbered item, both lines of a quote, and an indented code block start', () => {
    const notes = '1. Drain the pipe\n\n> Turn off\n> the water\n\n    code line';

    const blocks = toNoteBlocks(notes);

    expect(blocks).toMatchObject([
      { type: 'list', items: [[{ spans: [{ text: 'Drain the pipe', sourceOffset: 3 }] }]] },
      {
        type: 'quote',
        blocks: [
          {
            spans: [
              { text: 'Turn off', sourceOffset: 21, isSourceExact: true },
              { text: '\n', sourceOffset: 29, isSourceExact: true },
              { text: 'the water', sourceOffset: 32, isSourceExact: true },
            ],
          },
        ],
      },
      { type: 'code', text: 'code line', sourceOffset: 47, isSourceExact: true },
    ]);
  });

  it('points text written with an entity or an escape to the start of its paragraph', () => {
    const notes = 'Washer\n\nUse 3 &amp; 4 \\*wide\\* rings';

    const blocks = toNoteBlocks(notes);

    expect(blocks[1]).toMatchObject({
      type: 'paragraph',
      spans: [{ text: 'Use 3 & 4 *wide* rings', sourceOffset: 8, isSourceExact: false }],
    });
  });

  it('finds where text between HTML tags starts', () => {
    const notes = '<details>\n\nWX-12\n\n</details>';

    const blocks = toNoteBlocks(notes);

    expect(blocks).toMatchObject([
      { spans: [{ text: '<details>', sourceOffset: 0, isSourceExact: true }] },
      { spans: [{ text: 'WX-12', sourceOffset: 11, isSourceExact: true }] },
      { spans: [{ text: '</details>', sourceOffset: 18, isSourceExact: true }] },
    ]);
  });
});
