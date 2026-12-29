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

interface TurnChoice {
  names: string[];
  others: string;
}

export async function withHeavyTurn<Result>(
  harness: Harness,
  computer: Computer,
  work: () => Promise<Result>
): Promise<Result> {
  const names = TURNS[computer].map(turn => `${computer}-${turn}`);
  const others = `${OTHER_RUNS[computer]} the ${COMPUTER_NAMES[computer]}`;
  return withTurn(harness, { names, others }, work);
}

export async function withAppTurn<Result>(
  harness: Harness,
  stream: number,
  work: () => Promise<Result>
): Promise<Result> {
  const others = `Another program opens the app of stream ${stream}`;
  return withTurn(harness, { names: [`app-${stream}`], others }, work);
}

async function withTurn<Result>(
  harness: Harness,
  choice: TurnChoice,
  work: () => Promise<Result>
): Promise<Result> {
  const turn = await waitForTurn(harness, choice);

  try {
    return await work();
  } finally {
    turn.close();
  }
}

async function waitForTurn(harness: Harness, { names, others }: TurnChoice): Promise<DatabaseSync> {
  let turn = takeTurn(harness, names);

  if (turn === undefined) {
    process.stdout.write(`${others}, so this one waits for its turn.\n`);
  }

  while (turn === undefined) {
    await wait(POLL_MILLISECONDS);
    turn = takeTurn(harness, names);
  }

  return turn;
}

function takeTurn(harness: Harness, names: string[]): DatabaseSync | undefined {
  const folder = dirname(harness.databasePath);
  mkdirSync(folder, { recursive: true });
  const paths = names.map(name => join(folder, `turn-${name}.sqlite`));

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
