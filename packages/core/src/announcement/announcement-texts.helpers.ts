export function toRoutineStartText(routineName: string): string {
  return routineName;
}

export function toRoutineCompleteText(routineName: string): string {
  return `${routineName} complete`;
}

export function toResumingText(taskTitle: string): string {
  return `Resuming ${taskTitle}`;
}

export function toStepStartText(stepTitle: string): string {
  return stepTitle;
}
