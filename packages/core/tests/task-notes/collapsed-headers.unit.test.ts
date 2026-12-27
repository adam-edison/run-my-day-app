import { describe, expect, it } from 'vitest';

import {
  expandHeaders,
  noCollapsedHeaders,
  switchAllHeaders,
  switchHeader,
  toAllHeadersSwitch,
} from '../../src/task-notes/collapsed-headers.helpers';

const sinkNotes = [
  'Turn off the water first.',
  '## Parts',
  'Washer',
  '### Old part numbers',
  'WX-12',
  '## Did not work',
  'Tape around the pipe.',
].join('\n');

describe('collapsed headers of the Fix sink notes', () => {
  it('collapses and expands Parts, and leaves the header under it as it was', () => {
    const inner = switchHeader(noCollapsedHeaders, { place: 'notes', key: '1 3 Old part numbers' });
    const both = switchHeader(inner, { place: 'notes', key: '1 2 Parts' });
    const expanded = switchHeader(both, { place: 'notes', key: '1 2 Parts' });

    expect(both['notes']).toEqual(['1 3 Old part numbers', '1 2 Parts']);
    expect(expanded['notes']).toEqual(['1 3 Old part numbers']);
  });

  it('collapses every header at once when the task opens, and then expands every header at once', () => {
    const texts = [{ place: 'notes', text: sinkNotes }];

    const collapsed = switchAllHeaders(noCollapsedHeaders, texts);
    const expanded = switchAllHeaders(collapsed, texts);

    expect(toAllHeadersSwitch(noCollapsedHeaders, texts)).toBe('collapse');
    expect(collapsed['notes']).toEqual(['1 2 Parts', '1 3 Old part numbers', '1 2 Did not work']);
    expect(toAllHeadersSwitch(collapsed, texts)).toBe('expand');
    expect(expanded['notes']).toEqual([]);
  });

  it('expands every header at once while only one of them is collapsed', () => {
    const texts = [{ place: 'notes', text: sinkNotes }];
    const partsCollapsed = switchHeader(noCollapsedHeaders, { place: 'notes', key: '1 2 Parts' });

    const expanded = switchAllHeaders(partsCollapsed, texts);

    expect(toAllHeadersSwitch(partsCollapsed, texts)).toBe('expand');
    expect(expanded['notes']).toEqual([]);
  });
});

describe('collapsed headers of several texts', () => {
  it('expands the headers of an edited comment, and keeps the notes and the other comment as they were', () => {
    const collapsed = {
      notes: ['1 2 Parts'],
      'comment-a': ['1 2 Plumber'],
      'comment-b': ['1 2 Store'],
    };

    const expanded = expandHeaders(collapsed, 'comment-a');

    expect(expanded).toEqual({
      notes: ['1 2 Parts'],
      'comment-a': [],
      'comment-b': ['1 2 Store'],
    });
  });

  it('tells two headers with the same name apart', () => {
    const text = '## Monday\nRun\n### Notes\nOne\n## Tuesday\nSwim\n### Notes\nTwo';

    const collapsed = switchAllHeaders(noCollapsedHeaders, [{ place: 'notes', text }]);

    expect(collapsed['notes']).toEqual(['1 2 Monday', '1 3 Notes', '1 2 Tuesday', '2 3 Notes']);
  });

  it('has no switch for texts without a header that has text under it', () => {
    const texts = [
      { place: 'comment-a', text: 'Valve ordered' },
      { place: 'comment-b', text: '## Plumber' },
    ];

    expect(toAllHeadersSwitch(noCollapsedHeaders, texts)).toBe('none');
  });

  it('expands the headers of every comment while one of them is collapsed', () => {
    const texts = [
      { place: 'comment-a', text: '## Plumber\nThe valve is worn.' },
      { place: 'comment-b', text: '## Store\nClosed on Sunday.' },
    ];
    const plumberCollapsed = switchHeader(noCollapsedHeaders, {
      place: 'comment-a',
      key: '1 2 Plumber',
    });

    const expanded = switchAllHeaders(plumberCollapsed, texts);

    expect(toAllHeadersSwitch(plumberCollapsed, texts)).toBe('expand');
    expect(expanded).toEqual({ 'comment-a': [], 'comment-b': [] });
  });
});
