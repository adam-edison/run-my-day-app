import type { RunStoreInterface, SavedRun } from '@run-my-day/core/routine-run';

export class RunStoreFake implements RunStoreInterface {
  private runs: SavedRun[] = [];

  async readRuns(): Promise<SavedRun[]> {
    return this.runs;
  }

  async saveRun(run: SavedRun): Promise<void> {
    this.runs = [...this.runs.filter(({ runId }) => runId !== run.runId), run];
  }

  async removeRun(runId: string): Promise<void> {
    this.runs = this.runs.filter(run => run.runId !== runId);
  }
}
