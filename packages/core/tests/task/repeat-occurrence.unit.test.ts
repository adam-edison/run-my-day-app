import { describe, expect, it } from 'vitest';

import { repeatSchema } from '../../src/task/repeat.domain';

describe('a repeat that never lands on a date', () => {
  it('rejects every 12 months on the 31st set in April, and every 4 years on February 29 set in 2027', () => {
    const results = [
      repeatSchema.safeParse({
        rule: { frequency: 'monthly', interval: 12, on: { type: 'day', day: 31 } },
        startDate: '2027-04-10',
      }),
      repeatSchema.safeParse({
        rule: { frequency: 'yearly', interval: 4, month: 2, day: 29 },
        startDate: '2027-02-28',
      }),
    ];

    expect(results.map(result => result.error?.issues[0]?.message)).toEqual([
      'This repeat never lands on a date. Choose another day or interval.',
      'This repeat never lands on a date. Choose another day or interval.',
    ]);
  });

  it('accepts every 12 months on the 31st set in May, and every 4 years on February 29 set in 2028', () => {
    const results = [
      repeatSchema.safeParse({
        rule: { frequency: 'monthly', interval: 12, on: { type: 'day', day: 31 } },
        startDate: '2027-05-10',
      }),
      repeatSchema.safeParse({
        rule: { frequency: 'yearly', interval: 4, month: 2, day: 29 },
        startDate: '2028-02-29',
      }),
    ];

    expect(results.map(result => result.success)).toEqual([true, true]);
  });
});
