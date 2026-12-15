import { describe, expect, it } from 'vitest';

import { toCommentDateText } from '../../src/task-comment/task-comment';

describe('comment date', () => {
  it('dates a comment by its day in the device time zone', () => {
    expect(
      toCommentDateText('2026-12-15T03:00:00.000Z', '2026-12-15T12:00:00.000Z', 'America/New_York')
    ).toBe('14 Dec');
  });

  it('adds the year to a comment from an earlier year', () => {
    expect(toCommentDateText('2025-11-03T15:00:00.000Z', '2026-12-15T12:00:00.000Z', 'UTC')).toBe(
      '3 Nov 2025'
    );
  });
});
