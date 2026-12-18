import { describe, expect, it } from 'vitest';

import { toColorSchemeName, toThemeChoice } from '../../src/theme/theme';

describe('theme', () => {
  it('follows a light device with System', () => {
    expect(toColorSchemeName('system', 'light')).toBe('light');
  });

  it('follows a dark device with System', () => {
    expect(toColorSchemeName('system', 'dark')).toBe('dark');
  });

  it('keeps Light on a dark device', () => {
    expect(toColorSchemeName('light', 'dark')).toBe('light');
  });

  it('keeps Dark on a light device', () => {
    expect(toColorSchemeName('dark', 'light')).toBe('dark');
  });

  it('reads a stored Dark as Dark', () => {
    expect(toThemeChoice('dark')).toBe('dark');
  });

  it('reads a missing stored choice as System', () => {
    expect(toThemeChoice(null)).toBe('system');
  });

  it('reads an unknown stored choice as System', () => {
    expect(toThemeChoice('sepia')).toBe('system');
  });
});
