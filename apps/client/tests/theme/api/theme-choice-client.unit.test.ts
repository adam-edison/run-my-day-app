import { describe, expect, it } from 'vitest';

import { ThemeChoiceClient } from '../../../src/theme/api/theme-choice.client.web';
import { throwStorageRefusal, withStorage } from '../../_fixtures/authentication/storage-refusal';

describe('theme choice storage', () => {
  it('reads System on a new device, and Dark after Dark is saved', () => {
    const values = new Map<string, string>();
    const storage = {
      value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
    };

    withStorage(storage, () => {
      const themeChoice = new ThemeChoiceClient();

      expect(themeChoice.read()).toBe('system');

      themeChoice.save('dark');

      expect(new ThemeChoiceClient().read()).toBe('dark');
    });
  });

  it('reads System and tolerates a save when storage is blocked', () => {
    withStorage({ get: throwStorageRefusal }, () => {
      const themeChoice = new ThemeChoiceClient();
      expect(themeChoice.read()).toBe('system');
      expect(() => themeChoice.save('dark')).not.toThrow();
    });
  });
});
