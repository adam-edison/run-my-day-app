import { describe, expect, it } from 'vitest';

import {
  appendDurationDigit,
  deleteDurationDigit,
  toDurationParts,
  toDurationSeconds,
} from '../../src/task-editor/duration-entry.helpers';

describe('duration entry by digits', () => {
  it('fills 1, 2, and 3 from the right as 1 minute 23 seconds', () => {
    const one = appendDurationDigit('', '1');
    const two = appendDurationDigit(one, '2');
    const three = appendDurationDigit(two, '3');

    expect(toDurationParts(three)).toEqual({ hours: 0, minutes: 1, seconds: 23 });
  });

  it('ignores a 0 typed first', () => {
    expect(appendDurationDigit('', '0')).toBe('');
  });

  it('ignores a seventh digit', () => {
    expect(appendDurationDigit('123456', '7')).toBe('123456');
  });

  it('removes the last typed digit on backspace', () => {
    expect(deleteDurationDigit('123')).toBe('12');
  });

  it('reads 1, 3, 0, 0, 0 as 1 hour 30 minutes', () => {
    expect(toDurationSeconds('13000')).toBe(5400);
  });

  it('counts 90 in the seconds as 90 seconds', () => {
    expect(toDurationSeconds('90')).toBe(90);
  });

  it('reads no digits as zero', () => {
    expect(toDurationSeconds('')).toBe(0);
  });
});
