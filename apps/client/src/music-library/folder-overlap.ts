import { isFolder } from './folder-files';
import type { FolderOverlap } from './music-library.domain';

const ENOUGH_EQUAL_FILES = 20;

export async function findFolderOverlap(
  picked: FileSystemDirectoryHandle,
  listed: FileSystemDirectoryHandle
): Promise<FolderOverlap> {
  if ((await picked.isSameEntry(listed)) || (await isSameFolder(picked, listed))) {
    return 'same';
  }

  if ((await listed.resolve(picked)) !== null || (await hasFolderInside(listed, picked))) {
    return 'inside';
  }

  if ((await picked.resolve(listed)) !== null || (await hasFolderInside(picked, listed))) {
    return 'contains';
  }

  return 'none';
}

async function hasFolderInside(
  outer: FileSystemDirectoryHandle,
  inner: FileSystemDirectoryHandle
): Promise<boolean> {
  for await (const handle of outer.values()) {
    if (isFolder(handle) && (await isOrHasFolder(handle, inner))) {
      return true;
    }
  }

  return false;
}

async function isOrHasFolder(
  folder: FileSystemDirectoryHandle,
  searched: FileSystemDirectoryHandle
): Promise<boolean> {
  return (await isSameFolder(folder, searched)) || (await hasFolderInside(folder, searched));
}

async function isSameFolder(
  first: FileSystemDirectoryHandle,
  second: FileSystemDirectoryHandle
): Promise<boolean> {
  if (first.name !== second.name) {
    return false;
  }

  const equalFiles = await countEqualFiles(first, second);
  return equalFiles !== 'different' && equalFiles > 0;
}

async function countEqualFiles(
  first: FileSystemDirectoryHandle,
  second: FileSystemDirectoryHandle
): Promise<number | 'different'> {
  const firstHandles = await readSortedHandles(first);
  const secondHandles = await readSortedHandles(second);
  let equalFiles = 0;

  if (toNames(firstHandles) !== toNames(secondHandles)) {
    return 'different';
  }

  for (const [index, handle] of firstHandles.entries()) {
    const equal = await countEqualEntry(handle, secondHandles[index]);

    if (equal === 'different') {
      return 'different';
    }

    equalFiles += equal;

    if (equalFiles >= ENOUGH_EQUAL_FILES) {
      return equalFiles;
    }
  }

  return equalFiles;
}

async function countEqualEntry(
  first: FileSystemHandle,
  second: FileSystemHandle | undefined
): Promise<number | 'different'> {
  if (second === undefined || first.kind !== second.kind) {
    return 'different';
  }

  if (isFolder(first) && isFolder(second)) {
    return countEqualFiles(first, second);
  }

  const firstFile = await (first as FileSystemFileHandle).getFile();
  const secondFile = await (second as FileSystemFileHandle).getFile();
  const isEqual =
    firstFile.size === secondFile.size && firstFile.lastModified === secondFile.lastModified;
  return isEqual ? 1 : 'different';
}

async function readSortedHandles(folder: FileSystemDirectoryHandle): Promise<FileSystemHandle[]> {
  const handles: FileSystemHandle[] = [];

  for await (const handle of folder.values()) {
    handles.push(handle);
  }

  return handles.sort((first, second) => (first.name < second.name ? -1 : 1));
}

function toNames(handles: FileSystemHandle[]): string {
  const names = handles.map(handle => handle.name);
  return names.join('/');
}
