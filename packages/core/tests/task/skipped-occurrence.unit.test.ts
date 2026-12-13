import { describe, expect, it } from 'vitest';

import { toSkippedOccurrence } from '../../src/task/due-picker.helpers';
import { emptyRepeatDraft } from '../../src/task/repeat-draft.helpers';

describe('skip the occurrence', () => {
  it('moves daily ending after 3 times from Dec 16 to Dec 17, with 2 times left', () => {
    const skipped = toSkippedOccurrence({
      due: { date: '2026-12-16', time: '08:00' },
      repeat: { ...emptyRepeatDraft, preset: 'daily', ends: 'afterCount', endCount: '3' },
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(skipped).toEqual({
      type: 'skipped',
      due: { date: '2026-12-17', time: '08:00' },
      repeat: { ...emptyRepeatDraft, preset: 'daily', ends: 'afterCount', endCount: '2' },
    });
  });

  it('keeps "Weekly" on Thursday when it skips from Thursday the 17th to Thursday the 24th', () => {
    const skipped = toSkippedOccurrence({
      due: { date: '2026-12-17', time: '' },
      repeat: { ...emptyRepeatDraft, preset: 'weekly' },
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(skipped).toEqual({
      type: 'skipped',
      due: { date: '2026-12-24', time: '' },
      repeat: { ...emptyRepeatDraft, preset: 'weekly', unit: 'weeks', days: ['thursday'] },
    });
  });

  it('ends at the last time left, and for a task without a repeat', () => {
    const lastTime = toSkippedOccurrence({
      due: { date: '2026-12-16', time: '' },
      repeat: { ...emptyRepeatDraft, preset: 'daily', ends: 'afterCount', endCount: '1' },
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });
    const noRepeat = toSkippedOccurrence({
      due: { date: '2026-12-16', time: '' },
      repeat: emptyRepeatDraft,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect([lastTime, noRepeat]).toEqual([{ type: 'ended' }, { type: 'ended' }]);
  });
});
