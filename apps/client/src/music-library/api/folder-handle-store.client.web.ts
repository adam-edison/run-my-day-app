import type { FolderHandle, FolderHandleStoreInterface } from '../music-library.domain';

const DATABASE_NAME = 'run-my-day-music-folders';
const STORE_NAME = 'folders';

export class FolderHandleStoreClient implements FolderHandleStoreInterface {
  async read(folderId: string): Promise<FolderHandle | null> {
    const handle = await this.run<FolderHandle | undefined>('readonly', store =>
      store.get(folderId)
    );
    return handle ?? null;
  }

  async save(folderId: string, handle: FolderHandle): Promise<void> {
    await this.run('readwrite', store => store.put(handle, folderId));
  }

  async remove(folderId: string): Promise<void> {
    await this.run('readwrite', store => store.delete(folderId));
  }

  private async run<Result>(
    mode: IDBTransactionMode,
    request: (store: IDBObjectStore) => IDBRequest
  ): Promise<Result> {
    const opening = indexedDB.open(DATABASE_NAME, 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore(STORE_NAME);
    const database = await whenDone<IDBDatabase>(opening);

    try {
      const store = database.transaction(STORE_NAME, mode).objectStore(STORE_NAME);
      const answer = request(store);
      return await whenDone<Result>(answer);
    } finally {
      database.close();
    }
  }
}

function whenDone<Result>(request: IDBRequest): Promise<Result> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
