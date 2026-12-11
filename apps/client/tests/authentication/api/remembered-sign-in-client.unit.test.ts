import { describe, expect, it } from 'vitest';

import { RememberedSignInClient } from '../../../src/authentication/api/remembered-sign-in.client.web';
import { withStorage, throwStorageRefusal } from '../../_fixtures/authentication/storage-refusal';

describe('remembered sign-in storage', () => {
  it('reports no saved sign-in and tolerates writes when storage is blocked', () => {
    withStorage({ get: throwStorageRefusal }, () => {
      const rememberedSignIn = new RememberedSignInClient();

      expect(rememberedSignIn.isSaved()).toBe(false);
      expect(() => rememberedSignIn.save()).not.toThrow();
      expect(() => rememberedSignIn.remove()).not.toThrow();
    });
  });

  it('reports when a sign-in was saved and when it was removed', () => {
    const values = new Map<string, string>();
    const storage = {
      value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
      },
    };

    withStorage(storage, () => {
      const rememberedSignIn = new RememberedSignInClient();

      expect(rememberedSignIn.isSaved()).toBe(false);

      rememberedSignIn.save();

      expect(rememberedSignIn.isSaved()).toBe(true);

      rememberedSignIn.remove();

      expect(rememberedSignIn.isSaved()).toBe(false);
    });
  });
});
