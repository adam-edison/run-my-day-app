import type { Harness } from './harness.domain';
import { withProgressStore } from './progress-store';
import type { Computer } from './stream-place.domain';

interface UsedComputerRow {
  computer: Computer;
  may_run: number;
}

export function markComputerUsed(harness: Harness, computer: Computer): void {
  withProgressStore(harness.databasePath, database => {
    const save = database.prepare(
      'INSERT OR REPLACE INTO used_computers (computer, may_run) VALUES (?, 1)'
    );
    save.run(computer);
  });
}

export function markComputerStopped(harness: Harness, computer: Computer): void {
  withProgressStore(harness.databasePath, database => {
    const update = database.prepare('UPDATE used_computers SET may_run = 0 WHERE computer = ?');
    update.run(computer);
  });
}

export function forgetComputer(harness: Harness, computer: Computer): void {
  withProgressStore(harness.databasePath, database => {
    const remove = database.prepare('DELETE FROM used_computers WHERE computer = ?');
    remove.run(computer);
  });
}

export function listUsedComputers(harness: Harness): Computer[] {
  return readRows(harness).map(row => row.computer);
}

export function listRunningComputers(harness: Harness): Computer[] {
  return readRows(harness)
    .filter(row => row.may_run === 1)
    .map(row => row.computer);
}

function readRows(harness: Harness): UsedComputerRow[] {
  return withProgressStore(harness.databasePath, database => {
    const query = database.prepare('SELECT computer, may_run FROM used_computers');
    return query.all() as unknown as UsedComputerRow[];
  });
}
