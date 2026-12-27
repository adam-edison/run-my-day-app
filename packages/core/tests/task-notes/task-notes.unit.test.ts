import { describe, expect, it } from 'vitest';

import { toNoteBlocks } from '../../src/task-notes/task-notes.helpers';

describe('formatted task notes', () => {
  it('marks bold, italic, and code text in a paragraph', () => {
    expect(toNoteBlocks('Use **two** *new* `M6` bolts')).toMatchObject([
      {
        type: 'paragraph',
        spans: [
          { text: 'Use ', isBold: false, isItalic: false, isCode: false, href: null },
          { text: 'two', isBold: true, isItalic: false, isCode: false, href: null },
          { text: ' ', isBold: false, isItalic: false, isCode: false, href: null },
          { text: 'new', isBold: false, isItalic: true, isCode: false, href: null },
          { text: ' ', isBold: false, isItalic: false, isCode: false, href: null },
          { text: 'M6', isBold: false, isItalic: false, isCode: true, href: null },
          { text: ' bolts', isBold: false, isItalic: false, isCode: false, href: null },
        ],
      },
    ]);
  });

  it('keeps the first number of an ordered list', () => {
    const blocks = toNoteBlocks('3. Turn off the water\n4. Open the tap');

    expect(blocks).toMatchObject([{ type: 'list', isOrdered: true, start: 3 }]);
  });

  it('shows a script element as plain text', () => {
    expect(toNoteBlocks('<script>alert("hi")</script>')).toMatchObject([
      {
        type: 'paragraph',
        spans: [
          {
            text: '<script>alert("hi")</script>',
            isBold: false,
            isItalic: false,
            isCode: false,
            href: null,
          },
        ],
      },
    ]);
  });

  it('shows inline HTML in a paragraph as plain text', () => {
    const blocks = toNoteBlocks('Buy <b>two</b> washers');
    const texts = blocks.flatMap(block => (block.type === 'paragraph' ? block.spans : []));

    expect(texts.map(span => span.text).join('')).toBe('Buy <b>two</b> washers');
    expect(texts.every(span => !span.isBold)).toBe(true);
  });

  it('shows a javascript link as plain text without a link', () => {
    const blocks = toNoteBlocks('[Open](javascript:alert(1))');
    const spans = blocks.flatMap(block => (block.type === 'paragraph' ? block.spans : []));

    expect(spans.map(span => span.text).join('')).toBe('[Open](javascript:alert(1))');
    expect(spans.every(span => span.href === null)).toBe(true);
  });

  it('shows a link without a scheme as plain text without a link', () => {
    expect(toNoteBlocks('[Parts](parts)')).toMatchObject([
      {
        type: 'paragraph',
        spans: [{ text: 'Parts', isBold: false, isItalic: false, isCode: false, href: null }],
      },
    ]);
  });

  it('shows the details and summary tags as plain text, with the text between them', () => {
    const blocks = toNoteBlocks('<details>\n<summary>Old</summary>\n\nWX-12\n\n</details>');

    expect(blocks).toMatchObject([
      { type: 'paragraph', spans: [{ text: '<details>\n<summary>Old</summary>' }] },
      { type: 'paragraph', spans: [{ text: 'WX-12' }] },
      { type: 'paragraph', spans: [{ text: '</details>' }] },
    ]);
  });

  it('reads an image of this app as an image block between paragraphs', () => {
    const imagePath = '/api/images/0b6d2f8e-4a1c-4c2e-9f61-3d8a2b7c9e10';
    const notes = `The front light flickers.\n\n![bike-light](${imagePath})\n\nCheck the battery first.`;

    expect(toNoteBlocks(notes)).toMatchObject([
      { type: 'paragraph', spans: [{ text: 'The front light flickers.' }] },
      {
        type: 'image',
        path: imagePath,
        altText: 'bike-light',
        sourceOffset: 'The front light flickers.\n\n'.length,
        isSourceExact: true,
      },
      { type: 'paragraph', spans: [{ text: 'Check the battery first.' }] },
    ]);
  });

  it('splits a line with text around an image into a paragraph, the image, and a paragraph', () => {
    const imagePath = '/api/images/0b6d2f8e-4a1c-4c2e-9f61-3d8a2b7c9e10';
    const notes = `Before ![bike-light](${imagePath}) after`;

    expect(toNoteBlocks(notes)).toMatchObject([
      { type: 'paragraph', spans: [{ text: 'Before ' }] },
      { type: 'image', path: imagePath, sourceOffset: 'Before '.length },
      { type: 'paragraph', spans: [{ text: ' after' }] },
    ]);
  });

  it('shows the text of an image from an outside address and loads nothing', () => {
    const blocks = toNoteBlocks('![Front light](https://example.com/x.jpg)');

    expect(blocks).toMatchObject([{ type: 'paragraph', spans: [{ text: 'Front light' }] }]);
  });
});
