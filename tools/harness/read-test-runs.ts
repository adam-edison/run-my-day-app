import type { FinishedRun } from '../github/workflow-runs';
import type { Harness } from './harness.domain';
import { withProgressStore } from './progress-store';

export function chooseUnreadRuns(harness: Harness, runs: FinishedRun[]): FinishedRun[] {
  return withProgressStore(harness.databasePath, database => {
    const query = database.prepare('SELECT 1 FROM read_test_runs WHERE run_id = ? AND attempt = ?');
    return runs.filter(({ id, attempt }) => query.get(id, attempt) === undefined);
  });
}

export function saveRunRead(harness: Harness, { id, attempt }: FinishedRun): void {
  withProgressStore(harness.databasePath, database => {
    const save = database.prepare(
      'INSERT OR IGNORE INTO read_test_runs (run_id, attempt) VALUES (?, ?)'
    );
    save.run(id, attempt);
  });
}
