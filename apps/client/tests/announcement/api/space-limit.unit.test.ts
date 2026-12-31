import { describe, expect, it, vi } from 'vitest';

import { SpaceLimitClient } from '../../../src/announcement/api/space-limit.client.web';
import { throwStorageRefusal, withStorage } from '../../_fixtures/authentication/storage-refusal';

describe('the space limit in the browser', () => {
  it('reads 600 on a new device, and 1,200 after 1,200 is saved', () => {
    const values = new Map<string, string>();
    const storage = {
      value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
    };

    withStorage(storage, () => {
      const before = new SpaceLimitClient().read();
      new SpaceLimitClient().save(1200);
      expect([before, new SpaceLimitClient().read()]).toEqual([600, 1200]);
    });
  });

  it('reads 600 when the saved limit is not a step of 100 MB', () => {
    withStorage({ value: { getItem: () => '650' } }, () => {
      expect(new SpaceLimitClient().read()).toBe(600);
    });
  });

  it('reads 600 and tolerates a save when storage is blocked', () => {
    withStorage({ get: throwStorageRefusal }, () => {
      const spaceLimit = new SpaceLimitClient();
      expect(spaceLimit.read()).toBe(600);
      expect(() => spaceLimit.save(500)).not.toThrow();
    });
  });

  it('asks the browser how much space it allows, and knows nothing when the browser cannot say', async () => {
    vi.stubGlobal('navigator', { storage: { estimate: async () => ({ quota: 5_000_000_000 }) } });
    const allowed = await new SpaceLimitClient().readAllowedBytes();
    vi.stubGlobal('navigator', {});
    const unknown = await new SpaceLimitClient().readAllowedBytes();
    vi.unstubAllGlobals();

    expect([allowed, unknown]).toEqual([5_000_000_000, null]);
  });
});
