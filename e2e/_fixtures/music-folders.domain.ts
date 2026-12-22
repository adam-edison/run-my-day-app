export type MusicBrowser = 'computer' | 'android' | 'unsupported' | 'brave';

export type MusicFileKind = 'song' | 'noLength' | 'broken' | 'text';

export interface MusicFolderPage {
  showDirectoryPicker?: () => Promise<FileSystemDirectoryHandle>;
  nextMusicFolder: string | null;
  refusedMusicFolders: string[];
  heldMusicFiles: Promise<void> | null;
  releaseMusicFiles: () => void;
}
