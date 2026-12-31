import type { MusicFolder, MusicFolderProblem } from '@run-my-day/core/music-library';
import type { MusicFile } from '@run-my-day/core/music-player';
import type {
  FolderAccessAnswer,
  FolderListing,
  MusicFolderAccessInterface,
  MusicFolderPick,
  MusicFolderSupport,
  OpenedListedFile,
  OpenedMusicFolder,
} from '@run-my-day/core/music-library-screen';

import type { MusicFilesInterface, OpenedMusicFile } from '../../music-player/music-player.domain';
import { findFolderFile, listFolderFiles } from '../folder-files';
import { findFolderOverlap } from '../folder-overlap';
import type { ListingProgress } from '../folder-files.domain';
import type {
  FolderAccess,
  FolderHandle,
  FolderHandleStoreInterface,
  FolderOverlap,
  FolderPickerWindow,
  MusicFolderAccessClientInput,
  MusicTagsInterface,
} from '../music-library.domain';
import { FolderHandleStoreClient } from './folder-handle-store.client.web';
import { MusicTagsClient } from './music-tags.client.web';

const refusalTypes = {
  same: 'alreadyAdded',
  inside: 'insideListed',
  contains: 'containsListed',
} as const;

export class MusicFolderAccessClient implements MusicFolderAccessInterface, MusicFilesInterface {
  private readonly tags: MusicTagsInterface;
  private readonly handles: FolderHandleStoreInterface;

  constructor({
    tags = new MusicTagsClient(),
    handles = new FolderHandleStoreClient(),
  }: MusicFolderAccessClientInput = {}) {
    this.tags = tags;
    this.handles = handles;
  }

  readSupport(): MusicFolderSupport {
    if ((window as FolderPickerWindow).showDirectoryPicker !== undefined) {
      return 'supported';
    }

    if (navigator.userAgent.includes('Android')) {
      return 'needsChromeOnAndroid';
    }

    return 'brave' in navigator ? 'needsBraveSetting' : 'unsupported';
  }

  async pickFolder(listedFolders: MusicFolder[]): Promise<MusicFolderPick> {
    const picked = await openFolderPicker();

    if (picked === null) {
      return { type: 'canceled' };
    }

    for (const listed of listedFolders) {
      const access = await this.askForAccess(listed.id);

      if (access.type === 'refused') {
        return { type: 'listedNotAllowed', folderId: listed.id, folderName: listed.name };
      }

      const overlap = access.type === 'allowed' ? await readOverlap(picked, access.handle) : 'none';

      if (overlap !== 'none') {
        return { type: refusalTypes[overlap], folderName: listed.name };
      }
    }

    const id = crypto.randomUUID();
    await this.handles.save(id, picked);
    return { type: 'picked', folder: { id, name: picked.name } };
  }

  async forgetFolder(folderId: string): Promise<void> {
    await this.handles.remove(folderId);
  }

  async requestAccess(folderId: string): Promise<FolderAccessAnswer> {
    const access = await this.askForAccess(folderId);
    return access.type === 'refused' ? 'refused' : 'allowed';
  }

  async openFolders(folderIds: string[], listing: FolderListing): Promise<OpenedMusicFolder[]> {
    const accesses: FolderAccess[] = [];

    for (const folderId of folderIds) {
      const access = await this.askForAccess(folderId);
      accesses.push(access);
    }

    const allowedCount = accesses.filter(({ type }) => type === 'allowed').length;
    const progress = createListingProgress(allowedCount, listing);
    const openings = accesses.map(access => this.openFolder(access, progress));
    return Promise.all(openings);
  }

  async openFile({ folderId, path }: MusicFile): Promise<OpenedMusicFile> {
    const access = await this.askForAccess(folderId);

    if (access.type !== 'allowed') {
      return access;
    }

    try {
      const handle = await findFolderFile(access.handle, path);
      const file = await handle.getFile();
      return { type: 'opened', file };
    } catch (error) {
      return { type: hasName(error, 'NotAllowedError') ? 'refused' : 'notFound' };
    }
  }

  private async askForAccess(folderId: string): Promise<FolderAccess> {
    const handle = await this.handles.read(folderId);

    if (handle === null) {
      return { type: 'notFound' };
    }

    try {
      const permission = await handle.requestPermission({ mode: 'read' });
      return permission === 'granted' ? { type: 'allowed', handle } : { type: 'refused' };
    } catch (error) {
      return { type: isNotFound(error) ? 'notFound' : 'refused' };
    }
  }

  private async openFolder(
    access: FolderAccess,
    progress: ListingProgress
  ): Promise<OpenedMusicFolder> {
    if (access.type !== 'allowed') {
      const problem = access.type === 'refused' ? 'noAccess' : 'notFound';
      return { type: 'notOpened', problem };
    }

    try {
      const folderFiles = await listFolderFiles(access.handle, progress);
      const files = folderFiles.map(({ path, handle }) => ({
        path,
        open: () => this.openListedFile(handle),
      }));
      return { type: 'opened', files, checkAccess: () => checkFolderAccess(access.handle) };
    } catch (error) {
      return { type: 'notOpened', problem: toFolderProblem(error) };
    }
  }

  private async openListedFile(handle: FileSystemFileHandle): Promise<OpenedListedFile> {
    try {
      const file = await handle.getFile();
      const version = { size: file.size, modifiedAt: file.lastModified };
      return { type: 'opened', version, readTags: () => this.tags.readTags(file) };
    } catch (error) {
      return { type: isNotFound(error) ? 'gone' : 'notRead' };
    }
  }
}

function createListingProgress(
  folderCount: number,
  { signal, reportFolders }: FolderListing
): ListingProgress {
  let checkedCount = 0;
  let foundCount = folderCount;
  reportFolders({ checkedCount, foundCount });

  return {
    signal,
    countFolder(newFolderCount) {
      checkedCount += 1;
      foundCount += newFolderCount;
      reportFolders({ checkedCount, foundCount });
    },
  };
}

async function openFolderPicker(): Promise<FolderHandle | null> {
  const picker = window as FolderPickerWindow;

  try {
    const picked = await picker.showDirectoryPicker?.({ mode: 'read', startIn: 'music' });
    return picked ?? null;
  } catch (error) {
    if (hasName(error, 'AbortError')) {
      return null;
    }

    throw error;
  }
}

async function readOverlap(picked: FolderHandle, listed: FolderHandle): Promise<FolderOverlap> {
  try {
    return await findFolderOverlap(picked, listed);
  } catch (error) {
    if (isNotFound(error)) {
      return 'none';
    }

    throw error;
  }
}

async function checkFolderAccess(
  folder: FileSystemDirectoryHandle
): Promise<MusicFolderProblem | 'open'> {
  try {
    await folder.keys().next();
    return 'open';
  } catch (error) {
    return toFolderProblem(error);
  }
}

function toFolderProblem(error: unknown): MusicFolderProblem {
  return hasName(error, 'NotAllowedError') ? 'noAccess' : 'notFound';
}

function isNotFound(error: unknown): boolean {
  return hasName(error, 'NotFoundError');
}

function hasName(error: unknown, name: string): boolean {
  return error instanceof Error && error.name === name;
}
