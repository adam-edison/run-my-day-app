import type { ChangedTrack } from '../track-file/track-file.domain';

export interface ChangedTrackListInterface {
  listChangedTracks(): Promise<ChangedTrack[]>;
}

interface ChangedTracksScreenContext {
  changedTracks: ChangedTrack[];
}

export type ChangedTracksScreenEvent =
  | { type: 'refreshed' }
  | { type: 'loaded'; changedTracks: ChangedTrack[] }
  | { type: 'loadFailed' };

export interface ChangedTracksScreenMachineTypes {
  context: ChangedTracksScreenContext;
  events: ChangedTracksScreenEvent;
}
