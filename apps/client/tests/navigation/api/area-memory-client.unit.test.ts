import { describe, expect, it } from 'vitest';

import { AreaMemoryClient } from '../../../src/navigation/api/area-memory.client.web';
import { throwStorageRefusal, withStorage } from '../../_fixtures/authentication/storage-refusal';

const noPages = { shown: 'none', areas: {} };

describe('storage of the last pages', () => {
  it('reads the saved pages of the same user, and none for another user or after forget', () => {
    const values = new Map<string, string>();
    const storage = {
      value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
      },
    };

    withStorage(storage, () => {
      const library = { name: 'library/index', params: {} };
      new AreaMemoryClient().save('ada', {
        shown: 'Music',
        areas: { Music: { list: library, pages: [library] } },
      });

      const saved = new AreaMemoryClient().read('ada');
      expect(saved.areas.Music?.pages.map(({ name }) => name)).toEqual(['library/index']);
      expect(new AreaMemoryClient().read('grace')).toEqual(noPages);

      new AreaMemoryClient().forget();
      expect(new AreaMemoryClient().read('ada')).toEqual(noPages);
    });
  });

  it('reads no pages from damaged data', () => {
    const storage = { value: { getItem: () => '{"userId":' } };

    withStorage(storage, () => {
      expect(new AreaMemoryClient().read('ada')).toEqual(noPages);
    });
  });

  it('reads no pages and tolerates a save and a forget when storage is blocked', () => {
    withStorage({ get: throwStorageRefusal }, () => {
      const areaMemory = new AreaMemoryClient();

      expect(areaMemory.read('ada')).toEqual(noPages);
      expect(() => areaMemory.save('ada', { shown: 'none', areas: {} })).not.toThrow();
      expect(() => areaMemory.forget()).not.toThrow();
    });
  });
});
