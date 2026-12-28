import { describe, expect, it } from 'vitest';

import { mergeTaskEditedChanges } from '../../src/activity-log/task-edit-changes.helpers';

describe('merging two edits of one task', () => {
  it('keeps the value before the first edit and the value after the last edit', () => {
    const merged = mergeTaskEditedChanges(
      { title: { old: 'Pay rent', new: 'Pay the rent' } },
      { title: { old: 'Pay the rent', new: 'Pay December rent' } }
    );

    expect(merged).toEqual({ title: { old: 'Pay rent', new: 'Pay December rent' } });
  });

  it('keeps a field that only one of the two edits changed', () => {
    const merged = mergeTaskEditedChanges(
      { title: { old: 'Pay rent', new: 'Pay December rent' } },
      { due: { old: null, new: { date: '2026-12-18', time: null, isOptional: false } } }
    );

    expect(merged).toEqual({
      title: { old: 'Pay rent', new: 'Pay December rent' },
      due: { old: null, new: { date: '2026-12-18', time: null, isOptional: false } },
    });
  });

  it('drops a field that the later edit changed back to its first value', () => {
    const merged = mergeTaskEditedChanges(
      {
        title: { old: 'Pay rent', new: 'Pay the rent' },
        due: { old: null, new: { date: '2026-12-18', time: null, isOptional: false } },
      },
      {
        title: { old: 'Pay the rent', new: 'Pay rent' },
        due: { old: { date: '2026-12-18', time: null, isOptional: false }, new: null },
      }
    );

    expect(merged).toEqual({});
  });
});
