export interface SavedTask {
  id: string;
  steps: { id: string; title: string; estimateSeconds: number; loopCount: number }[];
}

export interface TaskProgress {
  status: string;
  steps: { id: string; status: string; timeSpentSeconds: number | null }[];
}
