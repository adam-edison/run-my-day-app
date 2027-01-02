import { describe, expect, it } from 'vitest';

import { toNoteBlocks } from '../../src/task-notes/task-notes.helpers';

describe('line breaks in formatted task notes', () => {
  it('starts a new line after a single line break, and a new paragraph after an empty line', () => {
    const notes = [
      'Turn off the water.',
      'Put a bucket under the pipe.',
      '',
      'Call the plumber if it still drips.',
      '- Washer',
      'the small one',
      '- Wrench',
    ].join('\n');

    expect(toNoteBlocks(notes)).toMatchObject([
      {
        type: 'paragraph',
        spans: [
          { text: 'Turn off the water.' },
          { text: '\n' },
          { text: 'Put a bucket under the pipe.' },
        ],
      },
      { type: 'paragraph', spans: [{ text: 'Call the plumber if it still drips.' }] },
      {
        type: 'list',
        items: [
          [
            {
              type: 'paragraph',
              spans: [{ text: 'Washer' }, { text: '\n' }, { text: 'the small one' }],
            },
          ],
          [{ type: 'paragraph', spans: [{ text: 'Wrench' }] }],
        ],
      },
    ]);
  });

  it('starts a new line inside a quote', () => {
    expect(toNoteBlocks('> Measure first.\n> Then cut.')).toMatchObject([
      {
        type: 'quote',
        blocks: [
          {
            type: 'paragraph',
            spans: [{ text: 'Measure first.' }, { text: '\n' }, { text: 'Then cut.' }],
          },
        ],
      },
    ]);
  });

  it('starts a new line inside a header', () => {
    expect(toNoteBlocks('Parts to buy\nfor the sink\n===')).toMatchObject([
      {
        type: 'heading',
        spans: [{ text: 'Parts to buy' }, { text: '\n' }, { text: 'for the sink' }],
      },
    ]);
  });

  it('shows a line break inside inline code as a space', () => {
    expect(toNoteBlocks('`WX-12\nWX-13`')).toMatchObject([
      { type: 'paragraph', spans: [{ text: 'WX-12 WX-13', isCode: true }] },
    ]);
  });

  it('keeps bold text bold on both sides of a line break', () => {
    expect(toNoteBlocks('**Turn off\nthe water**')).toMatchObject([
      {
        type: 'paragraph',
        spans: [
          { text: '' },
          { text: 'Turn off', isBold: true },
          { text: '\n', isBold: true },
          { text: 'the water', isBold: true },
          { text: '' },
        ],
      },
    ]);
  });

  it('finds where the text after a line break starts in the Markdown', () => {
    expect(toNoteBlocks('- Washer\n  the small one')).toMatchObject([
      {
        type: 'list',
        items: [
          [
            {
              spans: [
                { text: 'Washer', sourceOffset: 2, isSourceExact: true },
                { text: '\n', sourceOffset: 8, isSourceExact: true },
                { text: 'the small one', sourceOffset: 11, isSourceExact: true },
              ],
            },
          ],
        ],
      },
    ]);
  });

  it.each([
    { title: 'a single line break', before: '\n', after: '\n' },
    { title: 'two spaces and a line break', before: '  \n', after: '  \n' },
  ])('adds no empty line next to an image after $title', ({ before, after }) => {
    const image = '![pipe](/api/images/0b6d2f8e-4a1c-4c2e-9f61-3d8a2b7c9e10)';
    const notes = `The old pipe.${before}${image}${after}The new pipe.`;

    expect(toNoteBlocks(notes)).toMatchObject([
      { type: 'paragraph', spans: [{ text: 'The old pipe.' }] },
      { type: 'image', altText: 'pipe' },
      { type: 'paragraph', spans: [{ text: 'The new pipe.' }] },
    ]);
  });

  it('adds no empty line below a bold image', () => {
    const notes = '**![pipe](/api/images/0b6d2f8e-4a1c-4c2e-9f61-3d8a2b7c9e10)**\nThe new pipe.';

    const blocks = toNoteBlocks(notes);
    const texts = blocks.map(block =>
      block.type === 'paragraph' ? block.spans.map(span => span.text).join('') : block.type
    );

    expect(texts).toEqual(['image', 'The new pipe.']);
  });
});
