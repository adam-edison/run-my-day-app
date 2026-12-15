import { describe, expect, it } from 'vitest';

import { checkPasswordLength } from '../../src/authentication/authentication.helpers';

describe('password length', () => {
  it('refuses a password of 15 characters as too short', () => {
    expect(checkPasswordLength('x'.repeat(15))).toBe('tooShort');
  });

  it('allows a password of 16 characters', () => {
    expect(checkPasswordLength('x'.repeat(16))).toBe('allowed');
  });

  it('allows a password of 128 characters', () => {
    expect(checkPasswordLength('x'.repeat(128))).toBe('allowed');
  });

  it('refuses a password of 129 characters as too long', () => {
    expect(checkPasswordLength('x'.repeat(129))).toBe('tooLong');
  });
});
