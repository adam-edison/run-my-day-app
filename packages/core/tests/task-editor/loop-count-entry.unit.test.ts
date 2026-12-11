import { describe, expect, it } from 'vitest';

import { appendLoopCountDigit } from '../../src/task-editor/loop-count-entry.helpers';

describe('loop count entry by digits', () => {
  it('reads 1 and then 2 as 12 loops', () => {
    const one = appendLoopCountDigit('', '1');

    expect(appendLoopCountDigit(one, '2')).toBe('12');
  });

  it('ignores a 0 typed first', () => {
    expect(appendLoopCountDigit('', '0')).toBe('');
  });

  it('ignores a tenth digit', () => {
    expect(appendLoopCountDigit('123456789', '1')).toBe('123456789');
  });
});
