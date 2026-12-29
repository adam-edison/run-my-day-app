import type {
  FolderContents,
  FolderFile,
  FoundFolder,
  ListingProgress,
} from './music-library.domain';

export async function listFolderFiles(
  root: FileSystemDirectoryHandle,
  progress: ListingProgress
): Promise<FolderFile[]> {
  const files: FolderFile[] = [];
  const folders: FoundFolder[] = [{ parentPath: '', folder: root }];

  for (const found of folders) {
    progress.signal.throwIfAborted();
    const contents = await readContents(found);
    contents.files.forEach(file => files.push(file));
    contents.folders.forEach(folder => folders.push(folder));
    progress.countFolder(contents.folders.length);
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

async function readContents({ parentPath, folder }: FoundFolder): Promise<FolderContents> {
  const files: FolderFile[] = [];
  const folders: FoundFolder[] = [];

  for await (const [name, handle] of folder.entries()) {
    const path = `${parentPath}${name}`;

    if (isFolder(handle)) {
      folders.push({ parentPath: `${path}/`, folder: handle });
    } else {
      files.push({ path, handle: handle as FileSystemFileHandle });
    }
  }

  return { files, folders };
}
