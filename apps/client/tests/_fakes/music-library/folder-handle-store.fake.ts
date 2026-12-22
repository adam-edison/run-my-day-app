import type {
  FolderHandle,
  FolderHandleStoreInterface,
} from '../../../src/music-library/music-library.domain';

export class FolderHandleStoreFake implements FolderHandleStoreInterface {
  private readonly handles: Map<string, FolderHandle>;

  constructor(handles: Record<string, FolderHandle> = {}) {
    const entries = Object.entries(handles);
    this.handles = new Map(entries);
  }

  async read(folderId: string): Promise<FolderHandle | null> {
    return this.handles.get(folderId) ?? null;
  }

  async save(folderId: string, handle: FolderHandle): Promise<void> {
    this.handles.set(folderId, handle);
  }

  async remove(folderId: string): Promise<void> {
    this.handles.delete(folderId);
  }
}
