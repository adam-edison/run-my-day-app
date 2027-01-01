import type { PlannedSound, PlayableSound } from '@run-my-day/core/announcement';
import type { SavedSpeech } from '@run-my-day/core/speech-preparation';
import { onTestFinished, vi } from 'vitest';

import { AnnouncementPlayerClient } from '../../../src/announcement/api/announcement-player.client.web';
import { SoundStreamClient } from '../../../src/sound-stream/api/sound-stream.client';
import { MusicSoundFake } from '../../_fakes/music-player/music-sound.fake';
import { AudioContextFake } from '../../_fakes/announcement/audio-context.fake';

const STARTED_AT = new Date('2026-12-16T07:00:00.000Z').getTime();

const fileSeconds: Record<string, number> = {
  '/sounds/correct.wav': 0.5,
  '/sounds/toast.wav': 1,
  '/sounds/magic.wav': 4,
  '/sounds/chime.wav': 1,
  '/sounds/voice-volume.wav': 2,
};

export function openPlayer(
  speechSeconds: Record<string, number>,
  readMilliseconds = 0,
  soundSeconds: Record<string, number> = {}
) {
  vi.useFakeTimers({ now: STARTED_AT });
  AudioContextFake.opened = [];
  const page = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  vi.stubGlobal('document', page);
  vi.stubGlobal('AudioContext', AudioContextFake);
  vi.stubGlobal(
    'fetch',
    async (address: string) => new Response(toBytes(address, fileSeconds[address]))
  );
  onTestFinished(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const speechLibrary = {
    readSavedSpeech: async () => new Map<string, SavedSpeech>(),
    read: async (text: string) => {
      if (readMilliseconds > 0) {
        await new Promise(resolve => setTimeout(resolve, readMilliseconds));
      }

      return toBytes(text, speechSeconds[text]);
    },
    save: async () => undefined,
    remove: async () => undefined,
  };
  const ownSounds = { readOwnSound: async (id: string) => toBytes(id, 6) };
  const soundFiles = {
    readSoundFile: async (id: string) => toBytes(`file ${id}`, soundSeconds[id]),
  };
  const trackSounds = {
    readTrackSound: async ({ id }: { id: string }) => toBytes(`track ${id}`, soundSeconds[id]),
  };
  const clock = { now: () => new Date() };
  const musicSound = new MusicSoundFake();
  const soundStream = new SoundStreamClient();
  const files = { speechLibrary, ownSounds, soundFiles, trackSounds };
  const player = new AnnouncementPlayerClient({ ...files, clock, soundStream, musicSound });
  return {
    player,
    musicSound,
    tap: () => page.dispatchEvent(new Event('click')),
    showPage: (visibilityState: 'visible' | 'hidden') => {
      page.visibilityState = visibilityState;
      page.dispatchEvent(new Event('visibilitychange'));
    },
    readPlayed: () => AudioContextFake.opened.flatMap(({ played }) => played),
    readContext: () => AudioContextFake.opened[0],
  };
}

export function toSpeech(text: string, startSeconds: number, endSeconds: number): PlannedSound {
  const startsAt = STARTED_AT + startSeconds * 1000;
  const endsAt = STARTED_AT + endSeconds * 1000;
  return { key: text, listKey: text, sound: { type: 'speech', text }, startsAt, endsAt };
}

export function toDefault(text: string, startSeconds: number, endSeconds: number): PlannedSound {
  return { ...toSpeech(text, startSeconds, endSeconds), sound: { type: 'default', text } };
}

export function toList(sounds: [PlayableSound, number, number][]): PlannedSound[] {
  return sounds.map(([sound, startSeconds, endSeconds], index) => ({
    key: `list:${index}`,
    listKey: 'list',
    sound,
    startsAt: STARTED_AT + startSeconds * 1000,
    endsAt: STARTED_AT + endSeconds * 1000,
  }));
}

function toBytes(text: string, seconds: number | undefined): ArrayBuffer | null {
  return seconds === undefined ? null : new TextEncoder().encode(`${text}|${seconds}`).buffer;
}
