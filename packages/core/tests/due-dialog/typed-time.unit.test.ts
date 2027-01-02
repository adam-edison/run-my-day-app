import { describe, expect, it } from 'vitest';

import { toFullTime } from '../../src/due-dialog/typed-time.helpers';

describe('a due time typed in a short form', () => {
  it.each([
    ['930', '09:30'],
    ['134p', '13:34'],
    ['8a', '08:00'],
    ['8', '08:00'],
    ['0', '00:00'],
    ['23', '23:00'],
    ['130', '01:30'],
    ['130p', '13:30'],
    ['1330', '13:30'],
    ['0930', '09:30'],
    ['1334', '13:34'],
    ['9:30', '09:30'],
    ['8 AM', '08:00'],
    ['134pm', '13:34'],
    ['1:34p', '13:34'],
    ['1:34 PM', '13:34'],
    ['12a', '00:00'],
    ['12p', '12:00'],
    ['1230a', '00:30'],
    [' 8a ', '08:00'],
  ])('reads %j as %s', (text, time) => {
    expect(toFullTime(text)).toBe(time);
  });

  it('keeps a full time as it is', () => {
    expect(['00:00', '09:30', '23:59'].map(text => toFullTime(text))).toEqual([
      '00:00',
      '09:30',
      '23:59',
    ]);
  });

  it.each(['', '2570', '24', '2400', '960', '13p', '1334p', '0a', '12345', '9:3', 'p', 'lunch'])(
    'keeps %j, which is not a time, as it was typed',
    text => {
      expect(toFullTime(text)).toBe(text);
    }
  );
});
