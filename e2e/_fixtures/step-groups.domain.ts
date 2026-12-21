export interface GroupedTask {
  status: string;
  groups: { id: string; name: string; loopCount: number; position: number }[];
  steps: {
    title: string;
    estimateSeconds: number;
    groupId: string | null;
    status: string;
    timeSpentSeconds: number | null;
    finishedRounds: number;
    finishedLoops: number;
  }[];
}
