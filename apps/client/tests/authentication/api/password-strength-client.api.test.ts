import { describe, expect, it } from 'vitest';

import { PasswordStrengthClient } from '../../../src/authentication/api/password-strength.client';

describe('password strength client', () => {
  it('scores a heavily used password 0', async () => {
    const estimator = await new PasswordStrengthClient().loadEstimator();

    expect(estimator.score('password')).toBe(0);
  });

  it('scores 16 repeated letters 0', async () => {
    const estimator = await new PasswordStrengthClient().loadEstimator();

    expect(estimator.score('aaaaaaaaaaaaaaaa')).toBe(0);
  });

  it('scores a four-word passphrase 4', async () => {
    const estimator = await new PasswordStrengthClient().loadEstimator();

    expect(estimator.score('correct horse battery staple')).toBe(4);
  });

  it('loads the estimator once for repeated requests', async () => {
    const client = new PasswordStrengthClient();

    const [first, second] = await Promise.all([client.loadEstimator(), client.loadEstimator()]);

    expect(first).toBe(second);
  });
});
