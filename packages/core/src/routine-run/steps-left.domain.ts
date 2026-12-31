export interface StepLeft {
  key: string;
  taskId: string;
  stepId: string;
  stepTitle: string;
  taskTitle: string;
  loopCount: number;
  neededSeconds: number;
}

export interface StepsLeft {
  key: string;
  name: string;
  steps: StepLeft[];
}
