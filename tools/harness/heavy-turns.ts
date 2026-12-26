import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as wait } from 'node:timers/promises';

import type { Harness } from './harness.domain';
import { COMPUTER_NAMES, type Computer } from './stream-place.domain';

const TURNS: Record<Computer, number[]> = { macMini: [1], macBookPro: [1, 2] };
const OTHER_RUNS: Record<Computer, string> = {
  macMini: 'Another test run or web build uses',
  macBookPro: 'Two other test runs or web builds use',
};
const POLL_MILLISECONDS = 100;
const SQLITE_BUSY = 5;

export async function withHeavyTurn<Result>(
  harness: Harness,
  computer: Computer,
  work: () => Promise<Result>
): Promise<Result> {
  const turn = await waitForTurn(harness, computer);

  try {
    return await work();
  } finally {
    turn.close();
  }
}

async function waitForTurn(harness: Harness, computer: Computer): Promise<DatabaseSync> {
  let turn = takeTurn(harness, computer);

  if (turn === undefined) {
    const others = `${OTHER_RUNS[computer]} the ${COMPUTER_NAMES[computer]}`;
    process.stdout.write(`${others}, so this one waits for its turn.\n`);
  }

  while (turn === undefined) {
    await wait(POLL_MILLISECONDS);
    turn = takeTurn(harness, computer);
  }

  return turn;
}

function takeTurn(harness: Harness, computer: Computer): DatabaseSync | undefined {
  const folder = dirname(harness.databasePath);
  mkdirSync(folder, { recursive: true });
  const paths = TURNS[computer].map(turn => join(folder, `turn-${computer}-${turn}.sqlite`));

  for (const path of paths) {
    const lock = lockFile(path);

    if (lock !== undefined) {
      return lock;
    }
  }

  return undefined;
}

function lockFile(path: string): DatabaseSync | undefined {
  const database = new DatabaseSync(path, { timeout: 0 });

  try {
    database.exec('BEGIN EXCLUSIVE');
    return database;
  } catch (error) {
    database.close();

    if (error instanceof Error && 'errcode' in error && error.errcode === SQLITE_BUSY) {
      return undefined;
    }

    throw error;
  }
}
