import type { StepItem } from '@run-my-day/core/task-editor';

import type { CopiedStepsInterface } from '../step.domain';

export class CopiedStepsClient implements CopiedStepsInterface {
  private items: StepItem[] = [];
  private readonly listeners = new Set<() => void>();

  getItems = (): StepItem[] => this.items;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  copy(items: StepItem[]): void {
    this.items = items;
    this.listeners.forEach(listener => listener());
  }
}
