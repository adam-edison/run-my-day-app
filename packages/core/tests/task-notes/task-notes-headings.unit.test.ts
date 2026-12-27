import { describe, expect, it } from 'vitest';

import { toNoteBlocks } from '../../src/task-notes/task-notes.helpers';

describe('headers in task notes', () => {
  it('reads the Fix sink notes as text and two headers, with the parts list and the smaller header under Parts', () => {
    const notes = [
      'Turn off the water first.',
      '',
      '## Parts',
      '',
      '- Washer',
      '- [Install video](https://example.com/faucet)',
      '',
      '### Old part numbers',
      '',
      'WX-12',
      '',
      '## Did not work',
      '',
      'Tape around the pipe.',
    ].join('\n');

    expect(toNoteBlocks(notes)).toMatchObject([
      { type: 'paragraph', spans: [{ text: 'Turn off the water first.' }] },
      {
        type: 'heading',
        level: 2,
        spans: [{ text: 'Parts', isBold: false, isItalic: false, isCode: false, href: null }],
        blocks: [
          {
            type: 'list',
            isOrdered: false,
            start: 1,
            items: [
              [{ type: 'paragraph', spans: [{ text: 'Washer', href: null }] }],
              [
                {
                  type: 'paragraph',
                  spans: [{ text: 'Install video', href: 'https://example.com/faucet' }],
                },
              ],
            ],
          },
          {
            type: 'heading',
            level: 3,
            spans: [{ text: 'Old part numbers' }],
            blocks: [{ type: 'paragraph', spans: [{ text: 'WX-12' }] }],
          },
        ],
      },
      {
        type: 'heading',
        level: 2,
        spans: [{ text: 'Did not work' }],
        blocks: [{ type: 'paragraph', spans: [{ text: 'Tape around the pipe.' }] }],
      },
    ]);
  });

  it('puts each of the six header levels under the header above it', () => {
    const blocks = toNoteBlocks('# A\n\n## B\n\n### C\n\n#### D\n\n##### E\n\n###### F\n\nText');

    expect(blocks).toMatchObject([
      {
        level: 1,
        blocks: [
          {
            level: 2,
            blocks: [
              {
                level: 3,
                blocks: [
                  {
                    level: 4,
                    blocks: [
                      {
                        level: 5,
                        blocks: [
                          {
                            level: 6,
                            blocks: [{ type: 'paragraph', spans: [{ text: 'Text' }] }],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ]);
  });

  it('ends a header at a header of a higher level', () => {
    expect(toNoteBlocks('### Small\n\nOne\n\n# Big\n\nTwo')).toMatchObject([
      { level: 3, blocks: [{ spans: [{ text: 'One' }] }] },
      { level: 1, blocks: [{ spans: [{ text: 'Two' }] }] },
    ]);
  });

  it('keeps nothing under a header that the next header of its level follows', () => {
    expect(toNoteBlocks('## Tools\n\n## Parts\n\nWasher')).toMatchObject([
      { spans: [{ text: 'Tools' }], blocks: [] },
      { spans: [{ text: 'Parts' }], blocks: [{ spans: [{ text: 'Washer' }] }] },
    ]);
  });

  it('ends a header inside a quote and inside a list item where the quote and the item end', () => {
    expect(
      toNoteBlocks(
        '> ## Quoted\n>\n> Inside\n\nAfter the quote\n\n- ## Listed\n\n  Inside\n- Next item'
      )
    ).toMatchObject([
      {
        type: 'quote',
        blocks: [{ spans: [{ text: 'Quoted' }], blocks: [{ spans: [{ text: 'Inside' }] }] }],
      },
      { type: 'paragraph', spans: [{ text: 'After the quote' }] },
      {
        type: 'list',
        items: [
          [{ spans: [{ text: 'Listed' }], blocks: [{ spans: [{ text: 'Inside' }] }] }],
          [{ type: 'paragraph', spans: [{ text: 'Next item' }] }],
        ],
      },
    ]);
  });
});
