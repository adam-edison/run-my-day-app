import type { CatalogTrack } from '@run-my-day/core/music-library';
import type { FolderAccessAnswer } from '@run-my-day/core/music-library-screen';

import type { StepTrack, StepTrackFilesInterface } from '../../../src/own-sound/step-track.domain';

export class StepTracksFake implements StepTrackFilesInterface {
  private readonly filesByTitle: Record<string, CatalogTrack>;
  private readonly answers: FolderAccessAnswer[];

  constructor(filesByTitle: Record<string, CatalogTrack> = {}, answers: FolderAccessAnswer[] = []) {
    this.filesByTitle = filesByTitle;
    this.answers = answers;
  }

  async findFiles(tracks: StepTrack[]): Promise<ReadonlyMap<string, CatalogTrack>> {
    const pairs = tracks.flatMap(({ id, track }) => {
      const file = this.filesByTitle[track.title ?? ''];
      return file === undefined ? [] : [[id, file] as const];
    });
    return new Map(pairs);
  }

  async requestAccess(): Promise<FolderAccessAnswer> {
    return this.answers.shift() ?? 'allowed';
  }

  async readTrackSound(): Promise<ArrayBuffer | null> {
    return null;
  }
}
