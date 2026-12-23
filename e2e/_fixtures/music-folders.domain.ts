export type MusicBrowser = 'computer' | 'android' | 'unsupported' | 'brave';

export type MusicFileKind = 'song' | 'noLength' | 'broken' | 'text';

export interface MusicFolderPage {
  showDirectoryPicker?: () => Promise<FileSystemDirectoryHandle>;
  nextMusicFolder: string | null;
  refusedMusicFolders: string[];
  heldMusicFiles: Promise<void> | null;
  releaseMusicFiles: () => void;
}

export type MusicTags = Partial<
  Record<
    'title' | 'artist' | 'album' | 'genre' | 'mood' | 'date' | 'bpm' | 'key' | 'language',
    string
  >
>;
