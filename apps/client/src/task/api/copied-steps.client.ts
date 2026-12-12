import type { StepDraft } from '@run-my-day/core/task-editor';

import type { CopiedStepsInterface } from '../task.domain';

export class CopiedStepsClient implements CopiedStepsInterface {
  private steps: StepDraft[] = [];
  private readonly listeners = new Set<() => void>();

  getSteps = (): StepDraft[] => this.steps;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  copy(steps: StepDraft[]): void {
    this.steps = steps;
    this.listeners.forEach(listener => listener());
  }
}
