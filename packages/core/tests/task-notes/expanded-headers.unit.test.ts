import { describe, expect, it } from 'vitest';

import {
  expandAllHeaders,
  noExpandedHeaders,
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

    expect(both['notes']).toEqual(['1 3 Old part numbers', '1 2 Parts']);
    expect(collapsed['notes']).toEqual(['1 3 Old part numbers']);
  });

  it('expands every header, the typed one included, after a line is added under Did not work', () => {
    const edited = `${sinkNotes}\nGlue did not hold.\n## Tools\nWrench`;

    const expanded = expandAllHeaders(noExpandedHeaders, [{ place: 'notes', text: edited }]);

    expect(expanded['notes']).toEqual([
      '1 2 Parts',
      '1 3 Old part numbers',
      '1 2 Did not work',
      '1 2 Tools',
    ]);
  });

  it('keeps Parts expanded for an undo after it is renamed to Tools', () => {
    const before = expandAllHeaders(noExpandedHeaders, [
      { place: 'notes', text: '## Parts\nWasher' },
    ]);

    const renamed = expandAllHeaders(before, [{ place: 'notes', text: '## Tools\nWasher' }]);

    expect(renamed['notes']).toEqual(['1 2 Parts', '1 2 Tools']);
  });

  it('expands and collapses every header at once', () => {
    const texts = [{ place: 'notes', text: sinkNotes }];
    const partsExpanded = switchHeader(noExpandedHeaders, { place: 'notes', key: '1 2 Parts' });

    const all = switchAllHeaders(partsExpanded, texts);
    const none = switchAllHeaders(all, texts);

    expect(toAllHeadersSwitch(partsExpanded, texts)).toBe('expand');
    expect(all['notes']).toEqual(['1 2 Parts', '1 3 Old part numbers', '1 2 Did not work']);
    expect(toAllHeadersSwitch(all, texts)).toBe('collapse');
    expect(none['notes']).toEqual([]);
  });
});

describe('expanded headers of several texts', () => {
  it('keeps the notes and the other comment as they were when one comment is edited', () => {
    const partsExpanded = switchHeader(noExpandedHeaders, { place: 'notes', key: '1 2 Parts' });

    const expanded = expandAllHeaders(partsExpanded, [
      { place: 'comment-a', text: '## Plumber\nThe valve is worn.' },
    ]);

    expect(expanded).toEqual({ notes: ['1 2 Parts'], 'comment-a': ['1 2 Plumber'] });
  });

  it('tells two headers with the same name apart', () => {
    const text = '## Monday\nRun\n### Notes\nOne\n## Tuesday\nSwim\n### Notes\nTwo';

    const expanded = expandAllHeaders(noExpandedHeaders, [{ place: 'notes', text }]);

    expect(expanded['notes']).toEqual(['1 2 Monday', '1 3 Notes', '1 2 Tuesday', '2 3 Notes']);
  });

  it('has no switch for texts without a header that has text under it', () => {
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
    expect(all).toEqual({ 'comment-a': ['1 2 Plumber'], 'comment-b': ['1 2 Store'] });
  });
});
