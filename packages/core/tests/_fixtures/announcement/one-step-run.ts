import {
  type AnnouncedRun,
  followRuns,
  listPlannedSounds,
  type RunQueues,
} from '../../../src/announcement/announcement';
import type { DueAnnouncement } from '../../../src/announcement/announcement.domain';

const sounds = {
  speechMilliseconds: new Map([
    ['Cleaning', 1000],
    ['Dishes', 1000],
    ['Stretching', 1000],
    ['Squats', 1000],
    ['Stretching complete', 2000],
  ]),
  defaultSoundMilliseconds: 500,
};

interface OneStepRun {
  routineName: string;
  stepTitle: string;
  startedAt: number;
}

export function toOneStepRun({ routineName, stepTitle, startedAt }: OneStepRun): AnnouncedRun {
  const step = {
    entryKey: 'entry',
    completionCount: 0,
    taskId: 'task',
    taskTitle: 'Task',
    stepId: 'step',
    stepTitle,
    estimateSeconds: 60,
    waitForDone: false,
    loopNumber: 1,
    loopCount: 1,
    groups: [],
    routines: [],
  };
  return {
    phase: 'running',
    runId: routineName,
    openTaskIds: [],
    completedInnerRuns: [],
    background: [],
    name: routineName,
    steps: [step],
    currentIndex: 0,
    currentStartedAt: startedAt,
    currentEndsAt: startedAt + 60_000,
    viewEndsAt: Number.POSITIVE_INFINITY,
    pausedAt: null,
    pauseSeconds: null,
    blockEndsAt: null,
    blockAnnouncements: null,
    isBlockRepeating: false,
    nextBlock: null,
  };
}

type StartedRuns = { runId: string; state: AnnouncedRun }[];

export function followAt(queues: RunQueues, runs: StartedRuns, now: number): RunQueues {
  return follow(queues, runs, { now, leadMilliseconds: 0 });
}

export function followDuringMusic(queues: RunQueues, runs: StartedRuns, now: number): RunQueues {
  return follow(queues, runs, { now, leadMilliseconds: 100 });
}

export function followDayAt(
  runs: StartedRuns,
  dayAnnouncements: DueAnnouncement[],
  now: number
): RunQueues {
  return follow(new Map(), runs, { now, leadMilliseconds: 0, dayAnnouncements });
}

export function toLines(queues: RunQueues): string[] {
  return listPlannedSounds(queues).map(
    ({ startsAt, sound }) => `${startsAt} ${sound.type === 'speech' ? sound.text : 'default sound'}`
  );
}

function follow(
  queues: RunQueues,
  runs: StartedRuns,
  {
    dayAnnouncements = [],
    ...moment
  }: { now: number; leadMilliseconds: number; dayAnnouncements?: DueAnnouncement[] }
): RunQueues {
  const listed = runs.map(run => ({ ...run, isContinued: false }));
  return followRuns(
    queues,
    { runs: listed, background: [], sleeps: [], isElsewhere: false, dayAnnouncements },
    { openedAt: 0, sounds, ...moment }
  );
}
