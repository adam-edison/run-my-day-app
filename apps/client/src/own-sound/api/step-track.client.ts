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
  private readonly foundFiles = new Map<string, CatalogTrack>();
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
    const files = findPlaylistFiles({ entries: tracks, savedFiles, tracks: playable });
    this.rememberFiles(tracks, files);
    return files;
  }

  requestAccess(folderIds: string[]): Promise<FolderAccessAnswer> {
    const answer = this.access.then(() => this.askForFolders(folderIds));
    this.access = answer.catch(() => undefined);
    return answer;
  }

  async readTrackSound(track: StepTrack): Promise<ArrayBuffer | null> {
    const file = this.foundFiles.get(track.id) ?? (await this.findFiles([track])).get(track.id);
    await this.access;

    if (file === undefined || this.refusedFolderIds.has(file.folderId)) {
      return null;
    }

    const opened = await this.clients.musicFolderAccess.openFile(file);
    const sound = opened.type === 'opened' ? await readSoundFile(opened.file) : null;
    return sound?.bytes ?? null;
  }

  private rememberFiles(tracks: StepTrack[], files: ReadonlyMap<string, CatalogTrack>): void {
    tracks.forEach(({ id }) => this.foundFiles.delete(id));
    files.forEach((file, id) => this.foundFiles.set(id, file));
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
