import { describe, expect, it } from 'vitest';

import { toMusicMoment } from '../../src/run-music/run-music';
import { followDuringMusic, toLines, toOneStepRun } from '../_fixtures/announcement/one-step-run';

const blockAnnouncements = {
  startedAt: 0,
  endSetAt: 0,
  overbookedMinutes: 0,
  announcesStart: true,
  announcesOverbooked: true,
  announcesWarning: false,
  warningSeconds: 300,
  announcesEnd: true,
};

describe('the music of a routine in a block', () => {
  it('gets quieter while you hear that the block starts and ends', () => {
    const step = toOneStepRun({ routineName: 'Cleaning', stepTitle: 'Dishes', startedAt: 0 });
    const block = { blockEndsAt: 60_000, blockAnnouncements };
    const state = { ...step, ...block, announcesStart: false, announcesEnd: false };

    const queues = followDuringMusic(new Map(), [{ runId: 'cleaning', state }], 0);

    const music = { queues, musicChangesAt: Number.NEGATIVE_INFINITY };
    expect(toLines(queues)).toEqual(['100 Cleaning', '1600 Dishes', '60000 default sound']);
    expect(toMusicMoment(music, 0)).toMatchObject({ levelPercent: 100, changesAt: 25 });
    expect(toMusicMoment(music, 25)).toMatchObject({ levelPercent: 40, changesAt: 1100 });
    expect(toMusicMoment(music, 30_000)).toMatchObject({ levelPercent: 100, changesAt: 59_925 });
    expect(toMusicMoment(music, 59_925)).toMatchObject({ levelPercent: 40, changesAt: 60_500 });
  });

  it('pauses when the routine of the current step pauses it', () => {
    const run = toOneStepRun({ routineName: 'Morning', stepTitle: 'Dishes', startedAt: 0 });
    const cleaning = { key: 'cleaning', name: 'Cleaning', announcementMusic: 'pause' as const };
    const steps = run.steps.map(step => ({ ...step, routines: [cleaning] }));
    const block = { blockEndsAt: 60_000, blockAnnouncements };
    const state = { ...run, ...block, steps, announcesStart: false, announcesEnd: false };

    const queues = followDuringMusic(new Map(), [{ runId: 'morning', state }], 0);

    const music = { queues, musicChangesAt: Number.NEGATIVE_INFINITY };
    expect(toMusicMoment(music, 25).voice).toMatchObject({
      key: 'morning:block:start',
      announcementMusic: 'pause',
    });
    expect(toMusicMoment(music, 60_000)).toMatchObject({ levelPercent: 0, changesAt: 60_500 });
  });
});
