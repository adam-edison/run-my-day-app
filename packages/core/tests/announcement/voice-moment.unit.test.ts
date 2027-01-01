import { describe, expect, it } from 'vitest';

import { toVoiceMoment } from '../../src/announcement/announcement';
import { toQueues } from '../_fixtures/announcement/played-queues';

describe('the moments when the app speaks', () => {
  it('speaks during an announcement, and is silent before and after it', () => {
    const queues = toQueues([{ sound: 'speech', startsAt: 1000, endsAt: 1600 }]);

    expect(toVoiceMoment(queues, { now: 400, leadMilliseconds: 0 })).toEqual({
      voice: null,
      changesAt: 1000,
    });
    expect(toVoiceMoment(queues, { now: 1000, leadMilliseconds: 0 })).toEqual({
      voice: expect.objectContaining({ startsAt: 1000, endsAt: 1600 }),
      changesAt: 1600,
    });
    expect(toVoiceMoment(queues, { now: 1600, leadMilliseconds: 0 })).toEqual({
      voice: null,
      changesAt: null,
    });
  });

  it('goes straight to a name that pauses the music and follows half a second later', () => {
    const queues = toQueues(
      [
        { sound: 'speech', startsAt: 0, endsAt: 600 },
        { sound: 'default', startsAt: 1100, endsAt: 1600 },
      ],
      { announcementMusic: 'pause' }
    );

    expect(toVoiceMoment(queues, { now: 0, leadMilliseconds: 0 })).toEqual({
      voice: expect.objectContaining({ startsAt: 0, endsAt: 600 }),
      changesAt: 600,
    });
    expect(toVoiceMoment(queues, { now: 600, leadMilliseconds: 0 })).toEqual({
      voice: expect.objectContaining({ startsAt: 1100, endsAt: 1600 }),
      changesAt: 1600,
    });
    expect(toVoiceMoment(queues, { now: 1100, leadMilliseconds: 0 })).toEqual({
      voice: expect.objectContaining({ startsAt: 1100, endsAt: 1600 }),
      changesAt: 1600,
    });
  });

  it.each([
    { announcementMusic: 'lower' as const, startsAt: 1100 },
    { announcementMusic: 'pause' as const, startsAt: 1101 },
  ])(
    'is silent before a name at $startsAt with $announcementMusic, when the last one ended at 600',
    ({ announcementMusic, startsAt }) => {
      const queues = toQueues(
        [
          { sound: 'speech', startsAt: 0, endsAt: 600 },
          { sound: 'speech', startsAt, endsAt: 1600 },
        ],
        { announcementMusic }
      );

      expect(toVoiceMoment(queues, { now: 600, leadMilliseconds: 75 })).toEqual({
        voice: null,
        changesAt: startsAt - 75,
      });
    }
  );

  it('speaks from the first sound of a list until the end of its last sound', () => {
    const whistle = { id: 'whistle', type: 'builtInSound' as const, name: 'magic' as const };
    const sounds = [
      { sound: whistle, startsAt: 1000, endsAt: 1800 },
      { sound: { type: 'speech' as const, text: 'Shower' }, startsAt: 1800, endsAt: 2400 },
    ];
    const queues = toQueues([{ startsAt: 1000, endsAt: 2400, sounds }]);

    expect(toVoiceMoment(queues, { now: 1000, leadMilliseconds: 0 })).toEqual({
      voice: expect.objectContaining({ startsAt: 1000, endsAt: 2400 }),
      changesAt: 2400,
    });
    expect(toVoiceMoment(queues, { now: 1800, leadMilliseconds: 0 })).toEqual({
      voice: expect.objectContaining({ startsAt: 1000, endsAt: 2400 }),
      changesAt: 2400,
    });
  });

  it('never speaks for a list that plays nothing', () => {
    const queues = toQueues([{ startsAt: 1000, endsAt: 1000, sounds: [] }]);

    expect(toVoiceMoment(queues, { now: 950, leadMilliseconds: 75 })).toEqual({
      voice: null,
      changesAt: null,
    });
  });

  it('never speaks when no announcement has a time', () => {
    expect(toVoiceMoment(toQueues([null]), { now: 0, leadMilliseconds: 0 })).toEqual({
      voice: null,
      changesAt: null,
    });
  });
});
