export function toGroupStep(title: string, groupId: string | null) {
  return {
    title,
    estimateSeconds: 20,
    loopCount: 1,
    waitForDone: false,
    groupId,
    status: 'ready' as const,
    timeSpentSeconds: null,
    finishedRounds: 0,
    finishedLoops: 0,
  };
}
