export interface ByteRange {
  from: number;
  to: number;
}

export interface FilePart {
  start: number;
  end: number;
  bytes: ArrayBuffer;
}

export interface FoundFolder {
  parentPath: string;
  folder: FileSystemDirectoryHandle;
}

export interface FolderContents {
  files: FolderFile[];
  folders: FoundFolder[];
}

export interface ListingProgress {
  signal: AbortSignal;
  countFolder(newFolderCount: number): void;
}

export interface FolderFile {
  path: string;
  handle: FileSystemFileHandle;
}
