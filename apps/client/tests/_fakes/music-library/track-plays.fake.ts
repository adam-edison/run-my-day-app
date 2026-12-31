import type { PlaylistTrack } from '@run-my-day/core/playlist';
import type {
  FilePlays,
  FilePlaysInterface,
  TrackPlayRecorderInterface,
} from '@run-my-day/core/track-play';

export class TrackPlaysFake implements TrackPlayRecorderInterface, FilePlaysInterface {
  readonly recorded: PlaylistTrack[] = [];
  private readonly plays: FilePlays;

  constructor(plays: FilePlays = { playCount: 0, lastPlayedAt: null }) {
    this.plays = plays;
  }

  async recordPlay(track: PlaylistTrack): Promise<void> {
    this.recorded.push(track);
  }

  async readFilePlays(): Promise<FilePlays> {
    return this.plays;
  }
}
