export function toStepRun(
  { id, steps }: { id: string; steps: { id: string }[] },
  startedAt: string
) {
  return {
    taskId: id,
    stepId: steps[0]?.id,
    startedAt,
    estimateSeconds: 900,
    realSeconds: 0,
    pausedSeconds: 0,
    addedSeconds: 0,
    place: {
      position: 0,
      entryKey: '0:entry',
      routines: [],
      groups: [],
      loopNumber: 1,
      loopCount: 1,
    },
  };
}

export function toSkips(
  runs: { taskId: string; skip: object | null }[]
): Record<string, object | null> {
  return Object.fromEntries(runs.map(({ taskId, skip }) => [taskId, skip]));
}
