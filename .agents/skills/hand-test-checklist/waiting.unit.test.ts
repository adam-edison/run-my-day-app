import { describe, expect, it } from 'vitest';
import { isWaitingForDeveloper } from './hand-tests.mts';

describe('which hand tests wait for the developer', () => {
  it('waits for a hand test that was never submitted', () => {
    expect(
      isWaitingForDeveloper({ casesToTest: 6, stepsChangedAt: 1000, submittedAt: undefined })
    ).toBe(true);
  });

  it('stops waiting once a hand test with a failed case is submitted', () => {
    expect(isWaitingForDeveloper({ casesToTest: 3, stepsChangedAt: 1000, submittedAt: 2000 })).toBe(
      false
    );
  });

  it('waits again when the steps change after the last submission', () => {
    expect(isWaitingForDeveloper({ casesToTest: 3, stepsChangedAt: 3000, submittedAt: 2000 })).toBe(
      true
    );
  });

  it('never waits for a hand test whose cases all passed', () => {
    expect(
      isWaitingForDeveloper({ casesToTest: 0, stepsChangedAt: 3000, submittedAt: undefined })
    ).toBe(false);
  });
});
