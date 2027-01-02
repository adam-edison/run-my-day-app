import { describe, expect, it } from 'vitest';

import { toComparableInvitationCode } from '../../src/authentication/authentication';

describe('invitation code', () => {
  it.each([
    { typed: 'ABC123', comparable: 'abc123' },
    { typed: 'abc123', comparable: 'abc123' },
    { typed: ' ABC123 ', comparable: 'abc123' },
    { typed: 'OLD-1', comparable: 'old-1' },
    { typed: '', comparable: '' },
  ])('reads "$typed" as "$comparable"', ({ typed, comparable }) => {
    expect(toComparableInvitationCode(typed)).toBe(comparable);
  });
});
