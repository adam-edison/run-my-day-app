import type { BackgroundTask, RunStoreInterface, SavedRun } from '@run-my-day/core/routine-run';
import type { DeviceRuns } from '@run-my-day/core/running-device';

export class RunStoreFake implements RunStoreInterface {
  private runs: SavedRun[] = [];
  private backgroundTasks: BackgroundTask[] = [];

  async readRuns(): Promise<DeviceRuns> {
    return { runs: this.runs, background: this.backgroundTasks, elsewhere: null };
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
}
