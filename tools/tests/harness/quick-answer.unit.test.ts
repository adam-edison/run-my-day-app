import { describe, expect, it } from 'vitest';

import { readQuickAnswer } from '../../harness/hand-tests/quick-answer.domain';

describe('the answer that the developer gives with one press', () => {
  it('builds the plan when a stream asks whether it should build', () => {
    expect(readQuickAnswer('1. **A choice.**\n\nShould I build this?')).toBe('Build it');
    expect(readQuickAnswer('Correct any number, or write "build".')).toBe('Build it');
  });

  it('accepts every choice when a stream asks whether one is wrong', () => {
    expect(readQuickAnswer('Is one of these choices wrong?')).toBe('Nothing is wrong');
    expect(readQuickAnswer('Is one of these assumptions wrong?')).toBe('Nothing is wrong');
  });

  it('is missing for every other question', () => {
    expect(readQuickAnswer('Which sound do you want?')).toBeUndefined();
  });
});
