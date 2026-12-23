import { describe, expect, it } from 'vitest';

import { toShownTitle } from '../../src/music-library/track-title.helpers';

describe('shown title of a track', () => {
  it.each([
    ['03_eye-of-the-tiger.mp3', 'Eye Of The Tiger'],
    ['01 - First Coffee.flac', 'First Coffee'],
    ['Survivor - Burning Heart.mp3', 'Survivor - Burning Heart'],
    ['99 Problems.mp3', '99 Problems'],
    ['1979.mp3', '1979'],
    ['AC_DC live.mp3', 'AC DC Live'],
    ['Road trip/Disc 1/12. night drive.mp3', 'Night Drive'],
    ['01.mp3', '01'],
    ['01Song.mp3', 'Song'],
    ['1001_song.mp3', 'Song'],
    ['élan vital.mp3', 'Élan Vital'],
  ])('shows a file "%s" that has no title as "%s"', (path, shownTitle) => {
    expect(toShownTitle({ title: null, path })).toBe(shownTitle);
  });

  it('joins the letter and the accent of "E\u0301lan.mp3" into one character', () => {
    expect(toShownTitle({ title: null, path: 'E\u0301lan.mp3' })).toBe('\u00c9lan');
  });

  it('shows the title "eye of the tiger" from the tags as it is written', () => {
    expect(toShownTitle({ title: 'eye of the tiger', path: '03_other-name.mp3' })).toBe(
      'eye of the tiger'
    );
  });
});
