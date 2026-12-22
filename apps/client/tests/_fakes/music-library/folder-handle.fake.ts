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

function createFileHandle(name: string, { size, lastModified }: FakeFileContent) {
  return { kind: 'file', name, getFile: async () => ({ name, size, lastModified }) };
}

function isFile(content: FakeFileContent | FakeFolderContent): content is FakeFileContent {
  return typeof content.size === 'number';
}
