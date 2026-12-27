import { describe, expect, it } from 'vitest';

import {
  changeNoteText,
  noExpandedHeaders,
  startNoteEdit,
  switchAllHeaders,
  switchHeader,
  toAllHeadersSwitch,
} from '../../src/task-notes/expanded-headers.helpers';

const sinkNotes = [
  'Turn off the water first.',
  '## Parts',
  'Washer',
  '### Old part numbers',
  'WX-12',
  '## Did not work',
  'Tape around the pipe.',
].join('\n');

describe('expanded headers of the Fix sink notes', () => {
  it('expands and collapses Parts, and leaves the header under it as it was', () => {
    const inner = switchHeader(noExpandedHeaders, { place: 'notes', key: '1 3 Old part numbers' });
    const both = switchHeader(inner, { place: 'notes', key: '1 2 Parts' });
    const collapsed = switchHeader(both, { place: 'notes', key: '1 2 Parts' });

    expect(both.keys['notes']).toEqual(['1 3 Old part numbers', '1 2 Parts']);
    expect(collapsed.keys['notes']).toEqual(['1 3 Old part numbers']);
  });

  it('expands Tools typed above the expanded Parts, and keeps the other headers collapsed', () => {
    const partsExpanded = switchHeader(noExpandedHeaders, { place: 'notes', key: '1 2 Parts' });
    const editing = startNoteEdit(partsExpanded, { place: 'notes', text: sinkNotes });
    const after = sinkNotes.replace('## Parts', '## Tools\nWrench\n## Parts');

    const changed = changeNoteText(editing, { place: 'notes', before: sinkNotes, after });

    expect(changed.keys['notes']).toEqual(['1 2 Tools', '1 2 Parts']);
  });

  it('expands and collapses every header at once', () => {
    const texts = [{ place: 'notes', text: sinkNotes }];
    const partsExpanded = switchHeader(noExpandedHeaders, { place: 'notes', key: '1 2 Parts' });

    const all = switchAllHeaders(partsExpanded, texts);
    const none = switchAllHeaders(all, texts);

    expect(toAllHeadersSwitch(partsExpanded, texts)).toBe('expand');
    expect(all.keys['notes']).toEqual(['1 2 Parts', '1 3 Old part numbers', '1 2 Did not work']);
    expect(toAllHeadersSwitch(all, texts)).toBe('collapse');
    expect(none.keys['notes']).toEqual([]);
  });
});

describe('expanded headers after the text changes', () => {
  it('keeps the right one of two headers with the same name when one is typed above them', () => {
    const before = '## Monday\nRun\n## Notes\nOne\n## Tuesday\nSwim\n## Notes\nTwo';
    const secondExpanded = switchHeader(noExpandedHeaders, { place: 'notes', key: '2 2 Notes' });
    const editing = startNoteEdit(secondExpanded, { place: 'notes', text: before });

    const changed = changeNoteText(editing, {
      place: 'notes',
      before,
      after: `## Sunday\nRest\n## Notes\nZero\n${before}`,
    });

    expect(changed.keys['notes']).toEqual(['1 2 Sunday', '1 2 Notes', '3 2 Notes']);
  });

  it('expands a header that is renamed', () => {
    const editing = startNoteEdit(noExpandedHeaders, { place: 'notes', text: sinkNotes });

    const changed = changeNoteText(editing, {
      place: 'notes',
      before: sinkNotes,
      after: sinkNotes.replace('## Parts', '## Spare parts'),
    });

    expect(changed.keys['notes']).toEqual(['1 2 Spare parts']);
  });

  it('expands a header that had nothing under it when text is typed there', () => {
    const before = '## Tools\n## Parts\nWasher';
    const editing = startNoteEdit(noExpandedHeaders, { place: 'notes', text: before });

    const changed = changeNoteText(editing, {
      place: 'notes',
      before,
      after: '## Tools\nWrench\n## Parts\nWasher',
    });

    expect(changed.keys['notes']).toEqual(['1 2 Tools']);
  });

  it('keeps the headers below collapsed when a code block above them is typed step by step', () => {
    const editing = startNoteEdit(noExpandedHeaders, { place: 'notes', text: '## Parts\nWasher' });

    const halfTyped = changeNoteText(editing, {
      place: 'notes',
      before: '## Parts\nWasher',
      after: '```\n## Parts\nWasher',
    });
    const typed = changeNoteText(halfTyped, {
      place: 'notes',
      before: '```\n## Parts\nWasher',
      after: '```\n```\n## Parts\nWasher',
    });

    expect(halfTyped.keys['notes']).toEqual([]);
    expect(typed.keys['notes']).toEqual([]);
  });

  it('expands every header above an added image, and no other header', () => {
    const image = '![bike-light](/api/images/0b6d2f8e-4a1c-4c2e-9f61-3d8a2b7c9e10)';
    const editing = startNoteEdit(noExpandedHeaders, { place: 'notes', text: sinkNotes });

    const changed = changeNoteText(editing, {
      place: 'notes',
      before: sinkNotes,
      after: sinkNotes.replace('WX-12', `WX-12\n\n${image}\n`),
    });

    expect(changed.keys['notes']).toEqual(['1 2 Parts', '1 3 Old part numbers']);
  });

  it('expands a header of a new comment, and changes nothing in the notes', () => {
    const partsExpanded = switchHeader(noExpandedHeaders, { place: 'notes', key: '1 2 Parts' });

    const changed = changeNoteText(partsExpanded, {
      place: 'comment-a',
      before: '',
      after: '## Plumber\nThe valve is worn.',
    });

    expect(changed.keys['comment-a']).toEqual(['1 2 Plumber']);
    expect(changed.keys['notes']).toEqual(['1 2 Parts']);
  });
});

describe('the switch for every header', () => {
  it('is none for texts without a header that has text under it', () => {
    const texts = [
      { place: 'comment-a', text: 'Valve ordered' },
      { place: 'comment-b', text: '## Plumber' },
    ];

    expect(toAllHeadersSwitch(noExpandedHeaders, texts)).toBe('none');
  });

  it('expands the headers of every comment while one of them is collapsed', () => {
    const texts = [
      { place: 'comment-a', text: '## Plumber\nThe valve is worn.' },
      { place: 'comment-b', text: '## Store\nClosed on Sunday.' },
    ];
    const plumberExpanded = switchHeader(noExpandedHeaders, {
      place: 'comment-a',
      key: '1 2 Plumber',
    });

    const all = switchAllHeaders(plumberExpanded, texts);

    expect(toAllHeadersSwitch(plumberExpanded, texts)).toBe('expand');
    expect(all.keys['comment-a']).toEqual(['1 2 Plumber']);
    expect(all.keys['comment-b']).toEqual(['1 2 Store']);
  });
});
