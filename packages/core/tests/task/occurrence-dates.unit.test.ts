import fc from 'fast-check';
import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';

import { toOccurrenceDates } from '../../src/task/occurrence-dates.helpers';
import { toDatesOneByOne } from '../_fixtures/dates-one-by-one';
import { dates, repeats } from '../_fixtures/repeat-arbitraries';

const twoYears = 730;

describe('all dates of a repeat up to a last date', () => {
  it('are the dates that you get by completing the task on each of them', () => {
    const ends = fc.oneof(
      fc.constant({ type: 'never' as const }),
      fc.record({
        type: fc.constant('afterCount' as const),
        count: fc.integer({ min: 3, max: 20 }),
        completedCount: fc.integer({ min: 0, max: 2 }),
      }),
      dates.map(date => ({ type: 'onDate' as const, date }))
    );
    const inputs = fc.record({ repeat: repeats, dueDate: dates, ends });

    fc.assert(
      fc.property(inputs, ({ repeat: endless, dueDate, ends: chosenEnds }) => {
        const repeat = { ...endless, ends: chosenEnds };
        const lastDate = Temporal.PlainDate.from(dueDate).add({ days: twoYears }).toString();

        expect(
          toOccurrenceDates({
            dueDate,
            repeat,
            today: dueDate,
            lastDate,
            firstDayOfWeek: 'monday',
            toDay: date => date,
            toDueDate: day => day,
          })
        ).toEqual(toDatesOneByOne(repeat, dueDate, lastDate));
      }),
      { numRuns: 100 }
    );
  });
});
