import { describe, expect, it } from 'vitest';

import { toNotesFirstLine } from '../../src/task-notes/task-notes-first-line.helpers';

describe('first line of the notes', () => {
  it('is the first line that has text', () => {
    expect(toNotesFirstLine('\n\nGo easy on the left knee.\nUse the blue mat.')).toBe(
      'Go easy on the left knee.'
    );
  });

  it('is empty for notes without text', () => {
    expect(toNotesFirstLine('')).toBe('');
    expect(toNotesFirstLine(' \n\n ')).toBe('');
  });

  it('leaves out the Markdown marks of a heading, a list, bold text, and a link', () => {
    expect(toNotesFirstLine('## Before you start')).toBe('Before you start');
    expect(toNotesFirstLine('- Keep the **back straight**')).toBe('Keep the back straight');
    expect(toNotesFirstLine('See [the plan](https://example.com/plan)')).toBe('See the plan');
  });

  it('is the text of an image, or "Image" for an image without one', () => {
    expect(toNotesFirstLine('![photo.jpg](/api/images/0b6d2f8e-4a1c-4c2e-9f61-3d8a2b7c9e10)')).toBe(
      'photo.jpg'
    );
    expect(toNotesFirstLine('![](/api/images/0b6d2f8e-4a1c-4c2e-9f61-3d8a2b7c9e10)')).toBe('Image');
  });
});
