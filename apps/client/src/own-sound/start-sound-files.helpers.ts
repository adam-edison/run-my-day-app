import type { FollowedRuns } from '@run-my-day/core/announcement';
import type { CatalogTrack } from '@run-my-day/core/music-library';
import type { AddedSound, StartSound } from '@run-my-day/core/task';

import type { RunSoundFiles } from '../announcement/announcement.domain';
import type { ListedOwnSound } from './own-sound.domain';
import type { StepTrack } from './step-track.domain';

const LONGEST_MILLISECONDS = 6000;
const MILLISECONDS_PER_SECOND = 1000;

export function listRunTracks(followed: FollowedRuns): StepTrack[] {
  const tracks = listRunSounds(followed).filter(sound => sound.type === 'track');
  const pairs = tracks.map(track => [track.id, track] as const);
  return [...new Map(pairs).values()];
}

export function isLookingUpFiles(
  followed: FollowedRuns,
  { lookedUpIds, areOwnSoundsRead }: Pick<RunSoundFiles, 'lookedUpIds' | 'areOwnSoundsRead'>
): boolean {
  return listRunSounds(followed).some(
    ({ id, type }) =>
      (type === 'track' && !lookedUpIds.has(id)) || (type === 'ownSound' && !areOwnSoundsRead)
  );
}

export function toFileMilliseconds(
  ownSounds: ListedOwnSound[],
  trackFiles: ReadonlyMap<string, CatalogTrack>
): ReadonlyMap<string, number> {
  const soundLengths = ownSounds.flatMap(({ id, fileMilliseconds }) =>
    fileMilliseconds === null ? [] : [[id, fileMilliseconds] as const]
  );
  const trackLengths = [...trackFiles].map(([id, { lengthInSeconds }]) => {
    const milliseconds = Math.round(lengthInSeconds * MILLISECONDS_PER_SECOND);
    return [id, Math.min(LONGEST_MILLISECONDS, milliseconds)] as const;
  });
  return new Map([...soundLengths, ...trackLengths]);
}

export function toTriedOwnSound(ownSoundId: string): AddedSound {
  return { id: ownSoundId, type: 'ownSound', ownSoundId };
}

function listRunSounds({ runs, background }: FollowedRuns): StartSound[] {
  const steps = [...runs.flatMap(({ state }) => state.steps), ...background.flatMap(b => b.steps)];
  return steps.flatMap(step => step.startSounds ?? []);
}
