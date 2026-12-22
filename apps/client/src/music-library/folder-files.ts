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

export function isFolder(handle: FileSystemHandle): handle is FileSystemDirectoryHandle {
  return handle.kind === 'directory';
}
