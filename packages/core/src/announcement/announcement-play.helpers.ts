import type { StartSound } from '../task/start-sound.domain';
import type {
  AnnouncementPlay,
  AnnouncementSounds,
  DueAnnouncement,
  LengthOfSound,
  PlayableSound,
  TimedSound,
} from './announcement.domain';
import { findDefaultSound } from './default-sound.helpers';

export const VIBRATION_MILLISECONDS = 500;

export function toAnnouncementPlay(
  { text, startSounds }: Pick<DueAnnouncement, 'text' | 'startSounds'>,
  startsAt: number,
  sounds: AnnouncementSounds
): AnnouncementPlay {
  const lengths =
    startSounds === undefined
      ? [toSpeechLength(text, sounds)]
      : startSounds.flatMap(sound => toSoundLengths(sound, text, sounds));
  let endsAt = startsAt;
  const timed = lengths.map(({ sound, milliseconds }): TimedSound => {
    const soundStartsAt = endsAt;
    endsAt += milliseconds;
    return { sound, startsAt: soundStartsAt, endsAt };
  });
  return { startsAt, endsAt, sounds: timed };
}

export function withLaterStart(play: AnnouncementPlay, milliseconds: number): AnnouncementPlay {
  const sounds = play.sounds.map(sound => toLater(sound, milliseconds));
  return { ...toLater(play, milliseconds), sounds };
}

export function toSoundFileIds(sound: PlayableSound): string[] {
  if (sound.type === 'ownSound') {
    return [sound.ownSoundId];
  }

  return sound.type === 'track' ? [sound.id] : [];
}

function toLater<Timed extends Pick<TimedSound, 'startsAt' | 'endsAt'>>(
  timed: Timed,
  milliseconds: number
): Timed {
  return {
    ...timed,
    startsAt: timed.startsAt + milliseconds,
    endsAt: timed.endsAt + milliseconds,
  };
}

function toSoundLengths(
  sound: StartSound,
  text: string,
  sounds: AnnouncementSounds
): LengthOfSound[] {
  if (sound.type === 'announcement') {
    return [toSpeechLength(text, sounds)];
  }

  if (sound.type === 'vibration') {
    return sounds.canVibrate === true ? [{ sound, milliseconds: VIBRATION_MILLISECONDS }] : [];
  }

  if (sound.type === 'builtInSound') {
    return [{ sound, milliseconds: findDefaultSound(sound.name).milliseconds }];
  }

  return toSoundFileIds(sound).flatMap(fileId => {
    const milliseconds = sounds.fileMilliseconds?.get(fileId);
    return milliseconds === undefined ? [] : [{ sound, milliseconds }];
  });
}

function toSpeechLength(
  text: string,
  { speechMilliseconds, defaultSoundMilliseconds }: AnnouncementSounds
): LengthOfSound {
  const milliseconds = speechMilliseconds.get(text);
  return milliseconds === undefined
    ? { sound: { type: 'default', text }, milliseconds: defaultSoundMilliseconds }
    : { sound: { type: 'speech', text }, milliseconds };
}
