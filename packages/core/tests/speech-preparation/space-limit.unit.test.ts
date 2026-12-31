import { describe, expect, it } from 'vitest';

import {
  isSpaceLimit,
  toHigherSpaceLimit,
  toHighestSpaceLimit,
  toLowerSpaceLimit,
  toMegabytes,
  toSavedSpaceLimit,
  toSizeAmount,
} from '../../src/speech-preparation/speech-preparation';

describe('the choice of the space limit', () => {
  it('starts at 600 MB, and keeps a saved limit in steps of 100 MB', () => {
    const saved = [null, '800', '1200', '650', '300', 'much'];

    expect(saved.map(toSavedSpaceLimit)).toEqual([600, 800, 1200, 600, 600, 600]);
  });

  it('takes the space that the browser allows as the highest limit, in whole steps of 100 MB', () => {
    expect(toHighestSpaceLimit(10_737_418_240)).toBe(10_700);
    expect(toHighestSpaceLimit(250_000_000)).toBe(400);
  });

  it('shows sizes of 1,000 MB or more in GB', () => {
    const shown = [900, 1000, 1100, 10_700].map(toSizeAmount);

    expect(shown.map(({ text, unit }) => `${text} ${unit}`)).toEqual([
      '900 MB',
      '1 GB',
      '1.1 GB',
      '10.7 GB',
    ]);
  });

  it('goes up and down by 100 MB between 400 MB and the highest limit', () => {
    expect(toHigherSpaceLimit({ text: '900', unit: 'MB' }, 1100)).toBe(1000);
    expect(toHigherSpaceLimit({ text: '1.1', unit: 'GB' }, 1100)).toBe(1100);
    expect(toLowerSpaceLimit({ text: '1', unit: 'GB' }, 1100)).toBe(900);
    expect(toLowerSpaceLimit({ text: '400', unit: 'MB' }, 1100)).toBe(400);
  });

  it('goes to the nearest step above or below a typed number between two steps', () => {
    expect(toHigherSpaceLimit({ text: '650', unit: 'MB' }, 1100)).toBe(700);
    expect(toLowerSpaceLimit({ text: '650', unit: 'MB' }, 1100)).toBe(600);
    expect(toHigherSpaceLimit({ text: '', unit: 'MB' }, 1100)).toBe(400);
  });

  it('takes a typed number only when it is a step of 100 MB within the range', () => {
    const inMegabytes = ['500', '1200', '650', '300', '9000', 'five', ''];
    const inGigabytes = ['1.1', '1,2', '0.6', '2.3', '1.15', '0.3'];

    const typed = [
      ...inMegabytes.map(text => toMegabytes({ text, unit: 'MB' })),
      ...inGigabytes.map(text => toMegabytes({ text, unit: 'GB' })),
    ];

    expect(typed.filter(megabytes => isSpaceLimit(megabytes, 2300))).toEqual([
      500, 1200, 1100, 1200, 600, 2300,
    ]);
  });
});
