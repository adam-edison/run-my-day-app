import type { MusicFolderProblem } from '@run-my-day/core/music-library';

import type { OpenedMusicFile } from '../music-player/music-player.domain';
import type { FolderHandle } from './music-library.domain';

export async function toMissingFile(folder: FolderHandle): Promise<OpenedMusicFile> {
  const access = await checkFolderAccess(folder);

  if (access === 'open') {
    return { type: 'gone' };
  }

  return { type: access === 'noAccess' ? 'refused' : 'notFound' };
}

export async function checkFolderAccess(
  folder: FileSystemDirectoryHandle
): Promise<MusicFolderProblem | 'open'> {
  try {
    await folder.keys().next();
    return 'open';
  } catch (error) {
    return toFolderProblem(error);
  }
}

export function toFolderProblem(error: unknown): MusicFolderProblem {
  return hasName(error, 'NotAllowedError') ? 'noAccess' : 'notFound';
}

export function isNotFound(error: unknown): boolean {
  return hasName(error, 'NotFoundError');
}

export function hasName(error: unknown, name: string): boolean {
  return error instanceof Error && error.name === name;
}
