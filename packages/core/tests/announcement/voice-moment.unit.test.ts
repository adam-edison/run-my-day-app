import { describe, expect, it } from 'vitest';

import { toVoiceMoment } from '../../src/announcement/announcement';
import { toQueues } from '../_fixtures/announcement/played-queues';

describe('the moments when the app speaks', () => {
  it('speaks during an announcement, and is silent before and after it', () => {
    const queues = toQueues([{ sound: 'speech', startsAt: 1000, endsAt: 1600 }]);

    expect(toVoiceMoment(queues, { now: 400, leadMilliseconds: 0 })).toEqual({
      isSpeaking: false,
      changesAt: 1000,
    });
    expect(toVoiceMoment(queues, { now: 1000, leadMilliseconds: 0 })).toEqual({
      isSpeaking: true,
      changesAt: 1600,
    });
    expect(toVoiceMoment(queues, { now: 1600, leadMilliseconds: 0 })).toEqual({
      isSpeaking: false,
      changesAt: null,
    });
  });

  it('is silent in the half second between two names', () => {
    const queues = toQueues([
      { sound: 'speech', startsAt: 0, endsAt: 600 },
      { sound: 'default', startsAt: 1100, endsAt: 1600 },
    ]);

    expect(toVoiceMoment(queues, { now: 0, leadMilliseconds: 0 })).toEqual({
      isSpeaking: true,
      changesAt: 600,
    });
    expect(toVoiceMoment(queues, { now: 600, leadMilliseconds: 0 })).toEqual({
      isSpeaking: false,
      changesAt: 1100,
    });
    expect(toVoiceMoment(queues, { now: 1100, leadMilliseconds: 0 })).toEqual({
      isSpeaking: true,
      changesAt: 1600,
    });
  });

  it('never speaks when no announcement has a time', () => {
    expect(toVoiceMoment(toQueues([null]), { now: 0, leadMilliseconds: 0 })).toEqual({
      isSpeaking: false,
      changesAt: null,
    });
  });
});
