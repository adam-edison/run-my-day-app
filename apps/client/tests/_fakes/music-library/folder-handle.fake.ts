import type { FolderHandle } from '../../../src/music-library/music-library.domain';

interface FakeFileContent {
  size: number;
  lastModified: number;
}

export interface FakeFolderContent {
  [name: string]: FakeFileContent | FakeFolderContent;
}

export function createFolderHandleFake(
  name: string,
  content: FakeFolderContent,
  permission: PermissionState = 'granted'
): FolderHandle {
  const handles = Object.entries(content).map(([childName, child]) =>
    isFile(child) ? createFileHandle(childName, child) : createFolderHandleFake(childName, child)
  );
  const handle = {
    kind: 'directory',
    name,
    isSameEntry: async () => false,
    resolve: async () => null,
    requestPermission: async () => permission,
    getFileHandle: async (childName: string) => findHandle(handles, childName, 'file'),
    getDirectoryHandle: async (childName: string) => findHandle(handles, childName, 'directory'),
    async *entries() {
      yield* handles.map(child => [child.name, child]);
    },
    async *keys() {
      yield* handles.map(child => child.name);
    },
    async *values() {
      yield* handles;
    },
  };
  return handle as unknown as FolderHandle;
}

export function createComparedFolderFake(path: string): FolderHandle {
  const handle = {
    ...createFolderHandleFake(path.split('/').at(-1) ?? '', {}),
    path,
    isSameEntry: async (other: { path: string }) => other.path === path,
    resolve: async (other: { path: string }) =>
      other.path.startsWith(`${path}/`) ? other.path.slice(path.length + 1).split('/') : null,
  };
  return handle as unknown as FolderHandle;
}

function findHandle(handles: { kind: string; name: string }[], name: string, kind: string) {
  const handle = handles.find(child => child.name === name && child.kind === kind);

  if (handle === undefined) {
    throw new DOMException('A requested file or directory could not be found.', 'NotFoundError');
  }

  return handle;
}

function createFileHandle(name: string, { size, lastModified }: FakeFileContent) {
  return { kind: 'file', name, getFile: async () => ({ name, size, lastModified }) };
}

function isFile(content: FakeFileContent | FakeFolderContent): content is FakeFileContent {
  return typeof content.size === 'number';
}
