export interface SavedTask {
  id: string;
  steps: { id: string; title: string; estimateSeconds: number; loopCount: number }[];
}
