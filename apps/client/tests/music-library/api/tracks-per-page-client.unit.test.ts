import { describe, expect, it } from 'vitest';

import { TracksPerPageClient } from '../../../src/music-library/api/tracks-per-page.client.web';
import { throwStorageRefusal, withStorage } from '../../_fixtures/authentication/storage-refusal';

describe('tracks per page storage', () => {
  it('reads 100 on a new device, and 50 after 50 is saved', () => {
    const values = new Map<string, string>();
    const storage = {
      value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
    };

    withStorage(storage, () => {
      const tracksPerPage = new TracksPerPageClient();

      expect(tracksPerPage.read()).toBe(100);

      tracksPerPage.save(50);

      expect(new TracksPerPageClient().read()).toBe(50);
    });
  });

  it('reads 100 and tolerates a save when storage is blocked', () => {
    withStorage({ get: throwStorageRefusal }, () => {
      const tracksPerPage = new TracksPerPageClient();
      expect(tracksPerPage.read()).toBe(100);
      expect(() => tracksPerPage.save(50)).not.toThrow();
    });
  });
});
