import { toTask } from '../routine-editor/ready-routine-editor';

interface FinishedRounds {
  outer?: number;
  inner: number;
}

interface PushUpProgress {
  setLoops?: number;
  repLoops?: number;
  down?: FinishedRounds;
  up?: FinishedRounds;
  rest?: FinishedRounds;
}

const notStarted: FinishedRounds = { inner: 0 };

export function toPushUpWorkout({
  setLoops = 3,
  repLoops = 10,
  down = notStarted,
  up = notStarted,
  rest = notStarted,
}: PushUpProgress = {}) {
  const task = toTask('Push-up workout', 2);
  const steps = task.steps.flatMap(step => [
    { ...step, id: 'down', title: 'Down', groupId: 'rep', ...toRounds(down) },
    { ...step, id: 'up', title: 'Up', groupId: 'rep', ...toRounds(up) },
    {
      ...step,
      id: 'rest',
      title: 'Rest',
      estimateSeconds: 60,
      groupId: 'set',
      ...toRounds(rest),
    },
  ]);
  return {
    ...task,
    groups: [
      { id: 'set', name: 'Set', loopCount: setLoops, position: 0 },
      { id: 'rep', name: 'Rep', loopCount: repLoops, position: 0, parentGroupId: 'set' },
    ],
    steps,
  };
}

function toRounds({ outer, inner }: FinishedRounds) {
  return { finishedOuterRounds: outer, finishedRounds: inner };
}
