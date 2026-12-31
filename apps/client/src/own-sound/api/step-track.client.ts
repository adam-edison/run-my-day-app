import type { CatalogTrack } from '@run-my-day/core/music-library';
import type { FolderAccessAnswer } from '@run-my-day/core/music-library-screen';
import { findPlaylistFiles } from '@run-my-day/core/track-file';

import { readSoundFile } from '../../announcement/sound-file-reader';
import type {
  StepTrack,
  StepTrackClientInput,
  StepTrackFilesInterface,
} from '../step-track.domain';

export class StepTrackClient implements StepTrackFilesInterface {
  private readonly clients: StepTrackClientInput;
  private readonly refusedFolderIds = new Set<string>();
  private access: Promise<unknown> = Promise.resolve();

  constructor(clients: StepTrackClientInput) {
    this.clients = clients;
  }

  async findFiles(tracks: StepTrack[]): Promise<ReadonlyMap<string, CatalogTrack>> {
    if (tracks.length === 0) {
      return new Map();
    }

    const { musicCatalog } = this.clients;
    const [playable, savedFiles] = await Promise.all([
      musicCatalog.listPlayableTracks(),
      musicCatalog.listTrackFiles(),
    ]);
    return findPlaylistFiles({ entries: tracks, savedFiles, tracks: playable });
  }

  requestAccess(folderIds: string[]): Promise<FolderAccessAnswer> {
    const answer = this.access.then(() => this.askForFolders(folderIds));
    this.access = answer.catch(() => undefined);
    return answer;
  }

  async readTrackSound(track: StepTrack): Promise<ArrayBuffer | null> {
    const files = await this.findFiles([track]);
    const file = files.get(track.id);
    await this.access;

    if (file === undefined || this.refusedFolderIds.has(file.folderId)) {
      return null;
    }

    const opened = await this.clients.musicFolderAccess.openFile(file);
    const sound = opened.type === 'opened' ? await readSoundFile(opened.file) : null;
    return sound?.bytes ?? null;
  }

  private async askForFolders(folderIds: string[]): Promise<FolderAccessAnswer> {
    const { musicFolderAccess } = this.clients;

    for (const folderId of folderIds) {
      const answer = await musicFolderAccess.requestAccess(folderId);

      if (answer === 'refused') {
        this.refusedFolderIds.add(folderId);
      } else {
        this.refusedFolderIds.delete(folderId);
      }
    }

    return folderIds.some(folderId => this.refusedFolderIds.has(folderId)) ? 'refused' : 'allowed';
  }
}
