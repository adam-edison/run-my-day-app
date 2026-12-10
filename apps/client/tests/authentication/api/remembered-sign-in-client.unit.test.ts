import { describe, expect, it } from 'vitest';

import { RememberedSignInClient } from '../../../src/authentication/api/remembered-sign-in.client.web';
import {
  replaceStorage,
  throwStorageRefusal,
} from '../../_fixtures/authentication/storage-refusal';

describe('remembered sign-in storage', () => {
  it('reports no saved sign-in and tolerates writes when storage is blocked', () => {
    const restore = replaceStorage({ get: throwStorageRefusal });
    try {
      const rememberedSignIn = new RememberedSignInClient();
      expect(rememberedSignIn.isSaved()).toBe(false);
      expect(() => rememberedSignIn.save()).not.toThrow();
      expect(() => rememberedSignIn.remove()).not.toThrow();
    } finally {
      restore();
    }
  });

  it('reports when a sign-in was saved and when it was removed', () => {
    const values = new Map<string, string>();
    const restore = replaceStorage({
      value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
      },
    });
    try {
      const rememberedSignIn = new RememberedSignInClient();
      expect(rememberedSignIn.isSaved()).toBe(false);
      rememberedSignIn.save();
      expect(rememberedSignIn.isSaved()).toBe(true);
      rememberedSignIn.remove();
      expect(rememberedSignIn.isSaved()).toBe(false);
    } finally {
      restore();
    }
  });
});
