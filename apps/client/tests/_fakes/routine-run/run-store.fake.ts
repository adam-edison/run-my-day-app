import type {
  BackgroundTask,
  EventMemory,
  RunStoreInterface,
  SavedRun,
} from '@run-my-day/core/routine-run';
import type { DeviceRuns } from '@run-my-day/core/running-device';

export class RunStoreFake implements RunStoreInterface {
  private runs: SavedRun[] = [];
  private backgroundTasks: BackgroundTask[] = [];
  private eventMemory: EventMemory = { blocks: [], toldEventIds: [] };

  async readRuns(): Promise<DeviceRuns> {
    const { runs, backgroundTasks: background, eventMemory } = this;
    return { runs, background, eventMemory, elsewhere: null };
  }

  async readNewestRuns(): Promise<DeviceRuns> {
    return this.readRuns();
  }

  async takeRuns(): Promise<void> {}

  async saveRun(run: SavedRun): Promise<void> {
    this.runs = [...this.runs.filter(({ runId }) => runId !== run.runId), run];
  }

  async removeRun(runId: string): Promise<void> {
    this.runs = this.runs.filter(run => run.runId !== runId);
  }

  async saveBackgroundTasks(tasks: BackgroundTask[]): Promise<void> {
    this.backgroundTasks = tasks;
  }

  async saveEventMemory(memory: EventMemory): Promise<void> {
    this.eventMemory = memory;
  }
}
