import { describe, expect, it } from 'vitest';

import { defaultSounds, toDefaultSoundSettings } from '../../src/announcement/announcement';

describe('the default sound', () => {
  it('is one of ten sounds', () => {
    expect(defaultSounds.map(({ label }) => label)).toEqual([
      'Correct',
      'Toast',
      'Success',
      'Phone',
      'Wine glass',
      'Game chime',
      'Chime',
      'Swift gesture',
      'Emergence',
      'Magic',
    ]);
  });

  it('is Correct at 100% until you change it', () => {
    expect(toDefaultSoundSettings(undefined)).toEqual({ sound: 'correct', volume: 100 });
  });

  it('is Correct when the app no longer has the saved sound, and keeps the volume', () => {
    const settings = toDefaultSoundSettings({ sound: 'whistle', volume: 30 });

    expect(settings).toEqual({ sound: 'correct', volume: 30 });
  });
});
