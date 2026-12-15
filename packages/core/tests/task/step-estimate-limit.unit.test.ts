import { describe, expect, it } from 'vitest';

import { stepRequestSchema } from '../../src/task/task.domain';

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
});
