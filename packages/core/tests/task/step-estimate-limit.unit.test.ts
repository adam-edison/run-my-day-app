import { describe, expect, it } from 'vitest';

import { stepEstimateSecondsSchema } from '../../src/task/step-limits.domain';
import { stepRequestSchema } from '../../src/task/step-request.domain';

describe('step estimate limit', () => {
  it('accepts "Write the report" with an estimate of 24 h', () => {
    const result = stepRequestSchema.safeParse({
      title: 'Write the report',
      estimateSeconds: 86_400,
    });

    expect(result.success).toBe(true);
  });

  it('refuses "Write the report" with an estimate of 24 h 0 m 1 s', () => {
    const result = stepRequestSchema.safeParse({
      title: 'Write the report',
      estimateSeconds: 86_401,
    });

    expect(result.success).toBe(false);
  });

  it('refuses an estimate of 26 hours with the 24-hour message', () => {
    const result = stepEstimateSecondsSchema.safeParse(93_600);

    expect(result.error?.issues.map(issue => issue.message)).toEqual([
      'A step can be at most 24 hours.',
    ]);
  });

  it('refuses a zero estimate with the 1-second message', () => {
    const result = stepEstimateSecondsSchema.safeParse(0);

    expect(result.error?.issues.map(issue => issue.message)).toEqual(['Enter at least 1 second.']);
  });
});
