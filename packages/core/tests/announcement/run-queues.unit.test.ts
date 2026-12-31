import { describe, expect, it } from 'vitest';

import {
  type AnnouncedRun,
  listNextTexts,
  toMusicStartsAt,
} from '../../src/announcement/announcement';
import { followAt, toLines, toOneStepRun } from '../_fixtures/announcement/one-step-run';

describe('the time when new music can start', () => {
  it('is the end of a name while the app says it, and now between two names', () => {
    const state = toOneStepRun({ routineName: 'Cleaning', stepTitle: 'Dishes', startedAt: 0 });
    const queues = followAt(new Map(), [{ runId: 'cleaning', state }], 0);

    expect(toMusicStartsAt(queues, 400)).toBe(1000);
    expect(toMusicStartsAt(queues, 1200)).toBe(1200);
    expect(toMusicStartsAt(queues, 1600)).toBe(2500);
    expect(toMusicStartsAt(queues, 2600)).toBe(2600);
    expect(toMusicStartsAt(new Map(), 400)).toBe(400);
  });
});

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

    expect(toLines(second)).toEqual(['500 Stretching', '2000 Squats', '60500 Stretching complete']);
    expect(toLines(fourth)).toEqual([
      '500 Stretching',
      '2000 Squats',
      '60500 Stretching complete',
      '63000 Cleaning',
      '64500 Dishes',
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
      '1500 Dishes',
      '3000 default sound',
      '4000 Stretching',
      '5500 Squats',
      '61800 Stretching complete',
    ];
    expect(toLines(third)).toEqual(lines);
    expect(toLines(fourth)).toEqual(lines);
  });

  it('drops the later sentences of a run that leaves the list during a sentence', () => {
    const state = toOneStepRun({ routineName: 'Cleaning', stepTitle: 'Dishes', startedAt: 0 });
    const queues = followAt(new Map(), [{ runId: 'cleaning', state }], 0);

    const left = followAt(queues, [], 500);

    expect(toLines(queues)).toEqual(['0 Cleaning', '1500 Dishes', '60000 default sound']);
    expect(toLines(left)).toEqual(['0 Cleaning', '1500 Dishes']);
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

describe('the texts that a run says next', () => {
  it('lists the next ten announcements that are prepared, also behind a step with wait for done', () => {
    const state = toOneStepRun({ routineName: 'Cleaning', stepTitle: 'Shelf 1', startedAt: 0 });
    const steps = Array.from({ length: 20 }, (_, index) => ({
      ...state.steps[0]!,
      entryKey: `entry ${index}`,
      stepTitle: `Shelf ${index + 1}`,
      waitForDone: true,
    }));
    const speechMilliseconds = new Map(
      steps
        .map(({ stepTitle }) => [stepTitle, 1000] as const)
        .filter(([text]) => text !== 'Shelf 3')
    );

    const texts = listNextTexts(
      {
        runs: [{ runId: 'cleaning', isContinued: false, state: { ...state, steps } }],
        background: [],
        isElsewhere: false,
      },
      { speechMilliseconds, defaultSoundMilliseconds: 500 }
    );

    expect(texts).toEqual([
      'Shelf 1',
      'Shelf 2',
      'Shelf 4',
      'Shelf 5',
      'Shelf 6',
      'Shelf 7',
      'Shelf 8',
      'Shelf 9',
      'Shelf 10',
      'Shelf 11',
    ]);
  });
});
