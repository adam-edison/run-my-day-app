import { toStartSoundsText } from '@run-my-day/core/own-sound';
import type { StartSound } from '@run-my-day/core/task';

import type { ShownSoundFiles, ShownStartSound, SoundFileState } from './step-sounds.domain';

export function toShownStartSounds(
  startSounds: StartSound[],
  soundFiles: ShownSoundFiles
): ShownStartSound[] {
  const { ownSounds } = soundFiles;
  const known = startSounds.filter(
    sound => sound.type !== 'ownSound' || ownSounds.some(({ id }) => id === sound.ownSoundId)
  );
  return known.map(sound => ({
    key: sound.id,
    sound,
    name: toStartSoundsText([sound], ownSounds),
    fileState: toFileState(sound, soundFiles),
  }));
}

function toFileState(
  sound: StartSound,
  { ownSounds, lookedUpIds, files }: ShownSoundFiles
): SoundFileState {
  if (sound.type === 'builtInSound') {
    return 'ready';
  }

  if (sound.type === 'ownSound') {
    const ownSound = ownSounds.find(({ id }) => id === sound.ownSoundId);
    return ownSound?.fileMilliseconds === null ? 'missing' : 'ready';
  }

  if (sound.type === 'track' && lookedUpIds.has(sound.id)) {
    return files.has(sound.id) ? 'ready' : 'missing';
  }

  return 'none';
}
