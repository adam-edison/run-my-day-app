import { describe, expect, it } from 'vitest';

import {
  countStepsWithOwnSound,
  toOrderedOwnSounds,
  toOwnSoundName,
  toStartSoundsText,
} from '../../src/own-sound/own-sound';

const whistleId = '9c8b7a6d-5e4f-4d3c-8b2a-1f0e9d8c7b01';
const whistle = { id: whistleId, createdAt: '2026-12-10T10:00:00.000Z', name: 'Whistle' };

describe('the sounds that you add yourself', () => {
  it.each([
    ['Whistle.mp3', 'Whistle'],
    ['coach-whistle.wav', 'Coach Whistle'],
    ['10-second-warning.mp3', '10 Second Warning'],
    ['3-2-1.mp3', '3 2 1'],
    ['.mp3', '.mp3'],
  ])('makes the name from the file name "%s" when the file has no title', (fileName, name) => {
    expect(toOwnSoundName({ title: undefined, fileName })).toBe(name);
  });

  it('takes the title inside the file before the file name', () => {
    const name = toOwnSoundName({ title: ' coach WHISTLE (long) ', fileName: 'track-07.mp3' });

    expect(name).toBe('coach WHISTLE (long)');
  });

  it('makes the name from the file name when the title inside the file is empty', () => {
    expect(toOwnSoundName({ title: '  ', fileName: 'coach-whistle.wav' })).toBe('Coach Whistle');
  });

  it('lists the sounds in the order of their names, and the older of two equal names first', () => {
    const bell = { id: 'bell', createdAt: '2026-12-12T10:00:00.000Z', name: 'bell' };
    const newer = { ...whistle, id: 'newer', createdAt: '2026-12-13T10:00:00.000Z' };

    expect(toOrderedOwnSounds([newer, whistle, bell])).toEqual([bell, whistle, newer]);
  });

  it('counts each step that plays the sound once', () => {
    const first = { id: 'first', type: 'ownSound' as const, ownSoundId: whistleId };
    const second = { ...first, id: 'second' };
    const vibration = { id: 'vibration', type: 'vibration' as const };

    expect(
      countStepsWithOwnSound(
        [{ startSounds: [first, second] }, { startSounds: [vibration] }, {}],
        whistleId
      )
    ).toBe(1);
  });
});

describe('the text for the sounds of a step', () => {
  it('names each sound in its order, and says "Nothing" for an empty list', () => {
    const track = {
      title: null,
      artist: null,
      album: null,
      lengthInSeconds: 12,
      fileName: 'door-chime.mp3',
    };

    expect(
      toStartSoundsText(
        [
          { id: '1', type: 'ownSound', ownSoundId: whistleId },
          { id: '2', type: 'announcement' },
          { id: '3', type: 'builtInSound', name: 'wineGlass' },
          { id: '4', type: 'track', track },
          { id: '5', type: 'vibration' },
        ],
        [whistle]
      )
    ).toBe('Whistle, Announcement, Wine glass, Door Chime, Vibration');
    expect(toStartSoundsText([], [whistle])).toBe('Nothing');
  });
});
