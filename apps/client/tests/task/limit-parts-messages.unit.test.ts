import { describe, expect, it } from 'vitest';

import { toLimitEndText, toLimitUseText } from '../../src/task/limit-parts.messages';

describe('the texts beside "Within the limit" and "After the limit"', () => {
  it.each([
    {
      limit: { unit: 'minutes' as const, count: 15 },
      used: 600,
      nextSeconds: 600,
      useText: '10 of 15 min',
      endText: '5 min left, next needs 10 min',
    },
    {
      limit: { unit: 'minutes' as const, count: 90 },
      used: 90,
      nextSeconds: 5400,
      useText: '1 min 30 s of 90 min',
      endText: '1 h 28 min 30 s left, next needs 1 h 30 min',
    },
    {
      limit: { unit: 'minutes' as const, count: 15 },
      used: 900,
      nextSeconds: 300,
      useText: '15 of 15 min',
      endText: '0 min left, next needs 5 min',
    },
    {
      limit: { unit: 'minutes' as const, count: 15 },
      used: 600,
      nextSeconds: null,
      useText: '10 of 15 min',
      endText: null,
    },
    {
      limit: { unit: 'tasks' as const, count: 2 },
      used: 2,
      nextSeconds: null,
      useText: '2 of 2 tasks',
      endText: null,
    },
  ])('are "$useText" and "$endText"', ({ limit, used, nextSeconds, useText, endText }) => {
    expect(toLimitUseText({ limit, used, nextSeconds })).toBe(useText);
    expect(toLimitEndText({ limit, used, nextSeconds })).toBe(endText);
  });
});
