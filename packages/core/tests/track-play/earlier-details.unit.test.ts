import { describe, expect, it } from 'vitest';

import { toEarlierDetails } from '../../src/track-play/track-play';
import { toTestFile } from '../_fixtures/track-file/test-file';

const slowKettle = {
  title: 'Slow Kettle',
  artist: 'Mara Lindqvist',
  album: 'Tides',
  lengthInSeconds: 227,
};

describe('the earlier details of a file that changed', () => {
  it('follows "Slow Kettle" through a new name and then a new album', () => {
    const first = toTestFile('slow-kettle.mp3', slowKettle);
    const renamed = toTestFile('07 Slow Kettle.mp3', slowKettle);
    const retagged = toTestFile('07 Slow Kettle.mp3', { ...slowKettle, album: 'High Tides' });

    const afterRename = toEarlierDetails({ before: [first], after: [renamed], saved: [] });
    const afterRetag = toEarlierDetails({
      before: [renamed],
      after: [retagged],
      saved: afterRename,
    });

    expect(afterRename).toEqual([
      {
        details: { ...slowKettle, fileName: '07 Slow Kettle.mp3' },
        earlierDetails: [{ ...slowKettle, fileName: 'slow-kettle.mp3' }],
      },
    ]);
    expect(afterRetag).toEqual([
      {
        details: { ...slowKettle, album: 'High Tides', fileName: '07 Slow Kettle.mp3' },
        earlierDetails: [
          { ...slowKettle, fileName: '07 Slow Kettle.mp3' },
          { ...slowKettle, fileName: 'slow-kettle.mp3' },
        ],
      },
    ]);
  });

  it('finds nothing when the name and the title change at once', () => {
    const before = [toTestFile('slow-kettle.mp3', slowKettle)];
    const after = [toTestFile('kettle.mp3', { ...slowKettle, title: 'Fast Kettle' })];

    expect(toEarlierDetails({ before, after, saved: [] })).toEqual([]);
  });

  it.each([
    { lengthInSeconds: 229, count: 1 },
    { lengthInSeconds: 230, count: 0 },
  ])(
    'follows a new title at the same path to $count files when the length is $lengthInSeconds seconds, not 227',
    ({ lengthInSeconds, count }) => {
      const before = [toTestFile('01.mp3', slowKettle)];
      const after = [toTestFile('01.mp3', { ...slowKettle, title: 'Tide', lengthInSeconds })];

      expect(toEarlierDetails({ before, after, saved: [] })).toHaveLength(count);
    }
  );

  it('finds nothing when a file moves to another folder, is new, or stays the same', () => {
    const tide = toTestFile('tide.mp3', { ...slowKettle, title: 'Tide' });
    const before = [toTestFile('slow-kettle.mp3', slowKettle), tide];
    const moved = toTestFile('Tea/slow-kettle.mp3', slowKettle);
    const added = toTestFile('new.mp3', { ...slowKettle, title: 'New' });

    expect(toEarlierDetails({ before, after: [moved, tide, added], saved: [] })).toEqual([]);
  });

  it('follows each of two files that swap their names', () => {
    const tide = { ...slowKettle, title: 'Tide' };
    const before = [toTestFile('01.mp3', slowKettle), toTestFile('02.mp3', tide)];
    const after = [toTestFile('01.mp3', tide), toTestFile('02.mp3', slowKettle)];

    const earlier = toEarlierDetails({ before, after, saved: [] });

    expect(earlier).toEqual([
      {
        details: { ...tide, fileName: '01.mp3' },
        earlierDetails: [{ ...tide, fileName: '02.mp3' }],
      },
      {
        details: { ...slowKettle, fileName: '02.mp3' },
        earlierDetails: [{ ...slowKettle, fileName: '01.mp3' }],
      },
    ]);
  });

  it('keeps the other name when a file gets its first name back', () => {
    const first = toTestFile('a.mp3', slowKettle);
    const second = toTestFile('b.mp3', slowKettle);
    const saved = toEarlierDetails({ before: [first], after: [second], saved: [] });

    const back = toEarlierDetails({ before: [second], after: [first], saved });

    expect(back).toEqual([
      {
        details: { ...slowKettle, fileName: 'a.mp3' },
        earlierDetails: [{ ...slowKettle, fileName: 'b.mp3' }],
      },
    ]);
  });
});
