export function toGroupedStep(key: string, groupId: string | null) {
  return {
    key,
    title: key,
    estimateSeconds: 60,
    loopCount: 1,
    waitForDone: false,
    status: 'ready' as const,
    timeSpentSeconds: null,
    finishedRounds: 0,
    finishedLoops: 0,
    groupId,
  };
}
