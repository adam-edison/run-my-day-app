import { findDefaultSound } from '../announcement/default-sound.helpers';
import { toPlaylistTrackTitle } from '../playlist/playlist-track.helpers';
import type { StartSound } from '../task/start-sound.domain';
import type { OwnSound } from './own-sound.domain';
import type { StartSoundName } from './start-sound-name.domain';

export function toStartSoundNames(
  startSounds: StartSound[],
  ownSounds: OwnSound[]
): StartSoundName[] {
  return startSounds.flatMap((sound): StartSoundName[] => {
    if (sound.type === 'announcement' || sound.type === 'vibration') {
      return [{ type: sound.type }];
    }

    if (sound.type === 'builtInSound') {
      return [{ type: 'sound', name: findDefaultSound(sound.name).label }];
    }

    if (sound.type === 'track') {
      return [{ type: 'sound', name: toPlaylistTrackTitle(sound.track) }];
    }

    const ownSound = ownSounds.find(({ id }) => id === sound.ownSoundId);
    return ownSound === undefined ? [] : [{ type: 'sound', name: ownSound.name }];
  });
}

export function toStartSoundText(sound: StartSoundName): string {
  if (sound.type === 'sound') {
    return sound.name;
  }

  return sound.type === 'announcement' ? 'Announcement' : 'Vibration';
}

export function toStartSoundsText(startSounds: StartSound[], ownSounds: OwnSound[]): string {
  const names = toStartSoundNames(startSounds, ownSounds).map(toStartSoundText);
  return names.length === 0 ? 'Nothing' : names.join(', ');
}
