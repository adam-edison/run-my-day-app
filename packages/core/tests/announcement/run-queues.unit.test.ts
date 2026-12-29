import { describe, expect, it } from 'vitest';

import type { AnnouncedRun } from '../../src/announcement/announcement';
import { followAt, toLines, toOneStepRun } from '../_fixtures/announcement/one-step-run';

describe('the announcements of several runs', () => {
  it('says the cut-off sentence of a waiting run after the end of the run that interrupted it', () => {
    const state = toOneStepRun({ routineName: 'Cleaning', stepTitle: 'Dishes', startedAt: 0 });
    const paused: AnnouncedRun = { ...state, phase: 'paused', pausedAt: 500 };
    const resumed: AnnouncedRun = { ...state, currentEndsAt: 120_500 };
    const inner = toOneStepRun({
      routineName: 'Stretching',
      stepTitle: 'Squats',
      startedAt: 500,
    });
    const ended: AnnouncedRun = {
      ...inner,
      phase: 'complete',
      currentIndex: 1,
      currentStartedAt: 60_500,
    };
    const stretching = { runId: 'stretching', state: inner };

    const first = followAt(new Map(), [{ runId: 'cleaning', state }], 0);
    const second = followAt(first, [{ runId: 'cleaning', state: paused }, stretching], 500);
    const third = followAt(
      second,
      [
        { runId: 'cleaning', state: paused },
        { runId: 'stretching', state: ended },
      ],
      60_500
    );
    const fourth = followAt(third, [{ runId: 'cleaning', state: resumed }], 61_000);

    expect(toLines(second)).toEqual([
      '500 Stretching',
      '1500 Squats, 1 minute',
      '60500 Stretching complete',
    ]);
    expect(toLines(fourth)).toEqual([
      '500 Stretching',
      '1500 Squats, 1 minute',
      '60500 Stretching complete',
      '62500 Cleaning',
      '63500 Dishes, 1 minute',
      '120500 default sound',
    ]);
  });

  it('starts another run only after the last sentence of a run that ended early', () => {
    const state = toOneStepRun({ routineName: 'Cleaning', stepTitle: 'Dishes', startedAt: 0 });
    const ended: AnnouncedRun = {
      ...state,
      phase: 'complete',
      currentIndex: 1,
      currentStartedAt: 1500,
    };
    const stretching = {
      runId: 'stretching',
      state: toOneStepRun({ routineName: 'Stretching', stepTitle: 'Squats', startedAt: 1800 }),
    };

    const first = followAt(new Map(), [{ runId: 'cleaning', state }], 0);
    const second = followAt(first, [{ runId: 'cleaning', state: ended }], 1500);
    const third = followAt(second, [{ runId: 'cleaning', state: ended }, stretching], 1800);
    const fourth = followAt(third, [stretching], 1900);

    const lines = [
      '0 Cleaning',
      '1000 Dishes, 1 minute',
      '2000 default sound',
      '2500 Stretching',
      '3500 Squats, 1 minute',
      '61800 Stretching complete',
    ];
    expect(toLines(third)).toEqual(lines);
    expect(toLines(fourth)).toEqual(lines);
  });

  it('drops the later sentences of a run that leaves the list during a sentence', () => {
    const state = toOneStepRun({ routineName: 'Cleaning', stepTitle: 'Dishes', startedAt: 0 });
    const queues = followAt(new Map(), [{ runId: 'cleaning', state }], 0);

    const left = followAt(queues, [], 500);

    expect(toLines(queues)).toEqual(['0 Cleaning', '1000 Dishes, 1 minute', '60000 default sound']);
    expect(toLines(left)).toEqual(['0 Cleaning', '1000 Dishes, 1 minute']);
  });

  it('forgets a run that left the list, once its last sentence ended', () => {
    const state = toOneStepRun({ routineName: 'Cleaning', stepTitle: 'Dishes', startedAt: 0 });
    const queues = followAt(new Map(), [{ runId: 'cleaning', state }], 0);

    const whilePlaying = followAt(queues, [], 500);
    const afterwards = followAt(queues, [], 3000);

    expect([...whilePlaying.keys()]).toEqual(['cleaning']);
    expect([...afterwards.keys()]).toEqual([]);
  });
});
