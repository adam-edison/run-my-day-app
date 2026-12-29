import type {
  BackgroundTask,
  EventMemory,
  RunStoreInterface,
  SavedRun,
} from '@run-my-day/core/routine-run';

export class RunStoreFake implements RunStoreInterface {
  private runs: SavedRun[] = [];
  private backgroundTasks: BackgroundTask[] = [];
  private eventMemory: EventMemory = { blocks: [], toldEventIds: [] };

  async readRuns(): Promise<SavedRun[]> {
    return this.runs;
  }

  async saveRun(run: SavedRun): Promise<void> {
    this.runs = [...this.runs.filter(({ runId }) => runId !== run.runId), run];
  }

  async removeRun(runId: string): Promise<void> {
    this.runs = this.runs.filter(run => run.runId !== runId);
  }

  async readBackgroundTasks(): Promise<BackgroundTask[]> {
    return this.backgroundTasks;
  }

  async saveBackgroundTasks(tasks: BackgroundTask[]): Promise<void> {
    this.backgroundTasks = tasks;
  }

  async readEventMemory(): Promise<EventMemory> {
    return this.eventMemory;
  }

  async saveEventMemory(memory: EventMemory): Promise<void> {
    this.eventMemory = memory;
  }
}
