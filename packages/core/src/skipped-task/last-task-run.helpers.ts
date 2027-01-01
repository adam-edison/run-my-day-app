import type { LastTaskRun, StepPlay, TaskSkip } from './skipped-task.domain';

export function toLastTaskRuns(plays: StepPlay[]): LastTaskRun[] {
  const inOrder = [...plays].sort((first, second) => first.playedAt - second.playedAt);
  const playPairs = inOrder.map(play => [play.taskId, play] as const);
  const lastPlays = new Map(playPairs);
  const playsByRun = new Map<string, StepPlay[]>();
  inOrder.forEach(play => {
    const runKey = toRunKey(play);
    const runPlays = playsByRun.get(runKey) ?? [];
    runPlays.push(play);
    playsByRun.set(runKey, runPlays);
  });
  return [...lastPlays.values()].map(last => {
    const runKey = toRunKey(last);
    const runPlays = playsByRun.get(runKey) ?? [];
    const skips = listSkips(runPlays);
    return { taskId: last.taskId, playedAt: toMoment(last), skip: skips.at(-1) ?? null };
  });
}

export function toNewestTaskRuns(saved: LastTaskRun[], played: LastTaskRun[]): LastTaskRun[] {
  const savedPairs = saved.map(run => [run.taskId, run] as const);
  const runs = new Map(savedPairs);
  played.forEach(run => {
    const known = runs.get(run.taskId);

    if (known === undefined || Date.parse(run.playedAt) >= Date.parse(known.playedAt)) {
      runs.set(run.taskId, run);
    }
  });
  return [...runs.values()];
}

function listSkips(runPlays: StepPlay[]): TaskSkip[] {
  const lastPlays = new Map<string, StepPlay>();
  runPlays.forEach(play => {
    const placeKey = toPlaceKey(play);
    lastPlays.delete(placeKey);
    lastPlays.set(placeKey, play);
  });
  return [...lastPlays.values()].flatMap(play =>
    play.reason === null ? [] : [{ reason: play.reason, skippedAt: toMoment(play) }]
  );
}

function toRunKey({ runId, taskId }: StepPlay): string {
  return `${runId} ${taskId}`;
}

function toPlaceKey({ stepId, place }: StepPlay): string {
  const rounds = place.groups.map(({ roundNumber }) => roundNumber);
  return JSON.stringify([stepId, place.loopNumber, rounds]);
}

function toMoment({ playedAt }: StepPlay): string {
  return new Date(playedAt).toISOString();
}
