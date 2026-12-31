import { describe, expect, it } from 'vitest';

import { toVoiceMoment } from '../../src/announcement/announcement';
import { toQueues } from '../_fixtures/announcement/played-queues';

describe('the moments when the app speaks', () => {
  it('speaks during an announcement, and is silent before and after it', () => {
    const queues = toQueues([{ sound: 'speech', startsAt: 1000, endsAt: 1600 }]);

    expect(toVoiceMoment(queues, 400)).toEqual({ isSpeaking: false, changesAt: 1000 });
    expect(toVoiceMoment(queues, 1000)).toEqual({ isSpeaking: true, changesAt: 1600 });
    expect(toVoiceMoment(queues, 1600)).toEqual({ isSpeaking: false, changesAt: null });
  });

  it('is silent in the half second between two names', () => {
    const queues = toQueues([
      { sound: 'speech', startsAt: 0, endsAt: 600 },
      { sound: 'default', startsAt: 1100, endsAt: 1600 },
    ]);

    expect(toVoiceMoment(queues, 0)).toEqual({ isSpeaking: true, changesAt: 600 });
    expect(toVoiceMoment(queues, 600)).toEqual({ isSpeaking: false, changesAt: 1100 });
    expect(toVoiceMoment(queues, 1100)).toEqual({ isSpeaking: true, changesAt: 1600 });
  });

  it('never speaks when no announcement has a time', () => {
    expect(toVoiceMoment(toQueues([null]), 0)).toEqual({ isSpeaking: false, changesAt: null });
  });
});
