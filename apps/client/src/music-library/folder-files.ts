import type { FolderFile } from './music-library.domain';

export async function listFolderFiles(
  folder: FileSystemDirectoryHandle,
  parentPath = ''
): Promise<FolderFile[]> {
  const files: FolderFile[] = [];

  for await (const [name, handle] of folder.entries()) {
    const path = `${parentPath}${name}`;

    if (isFolder(handle)) {
      const innerFiles = await listFolderFiles(handle, `${path}/`);
      innerFiles.forEach(file => files.push(file));
    } else {
      files.push({ path, handle: handle as FileSystemFileHandle });
    }
  }

  return files;
}

export async function findFolderFile(
  folder: FileSystemDirectoryHandle,
  path: string
): Promise<FileSystemFileHandle> {
  const [name = '', ...innerNames] = path.split('/');

  if (innerNames.length === 0) {
    return folder.getFileHandle(name);
  }

  const innerFolder = await folder.getDirectoryHandle(name);
  const innerPath = innerNames.join('/');
  return findFolderFile(innerFolder, innerPath);
}

export function isFolder(handle: FileSystemHandle): handle is FileSystemDirectoryHandle {
  return handle.kind === 'directory';
}
