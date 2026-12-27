import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as wait } from 'node:timers/promises';

import { describe, expect, it } from 'vitest';

import {
  freeStream,
  holdTicket,
  listHeldTickets,
  openProgressStore,
  readPostTimes,
  savePostsSeenAt,
} from '../../harness/progress-store';
import { listStreamSessions } from '../../harness/session-store';
import { createDatabasePath } from '../_fixtures/harness/harness';
import { createFakeProgram } from '../_fixtures/secret-values/secret-value-check';

describe('the harness progress store', () => {
  describe('when the database and its folder are missing', () => {
    it('creates them', async () => {
      const databasePath = await createDatabasePath();

      const database = openProgressStore(databasePath);
      database.close();

      expect(existsSync(databasePath)).toBe(true);
    });
  });

  describe('when the store is closed and opened again', () => {
    it('keeps the ticket each stream holds', async () => {
      const databasePath = await createDatabasePath();
      const firstOpen = openProgressStore(databasePath);
      holdTicket(firstOpen, { stream: 2, ticketNumber: 38, ticketTitle: 'Scan music folders' });
      firstOpen.close();

      const secondOpen = openProgressStore(databasePath);
      const heldTickets = listHeldTickets(secondOpen);
      secondOpen.close();

      expect(heldTickets).toEqual([
        { stream: 2, ticketNumber: 38, ticketTitle: 'Scan music folders' },
      ]);
    });
  });

  describe('when a ticket was held before the harness watched GitHub', () => {
    it('starts its post times when the harness opens the database, not at the first check', async () => {
      const databasePath = await createDatabasePath();
      mkdirSync(dirname(databasePath), { recursive: true });
      const olderDatabase = new DatabaseSync(databasePath);
      olderDatabase.exec(`
        CREATE TABLE held_tickets (
          stream INTEGER PRIMARY KEY,
          ticket_number INTEGER NOT NULL UNIQUE,
          ticket_title TEXT NOT NULL
        );
        INSERT INTO held_tickets VALUES (1, 38, 'Scan music folders');
      `);
      olderDatabase.close();

      openProgressStore(databasePath).close();
      const openedBy = Date.now();
      await wait(50);
      const database = openProgressStore(databasePath);
      const times = readPostTimes(database, 38);
      database.close();

      expect(Date.parse(times.heldAt)).toBeLessThanOrEqual(openedBy);
      expect(times.seenAt).toBe(times.heldAt);
    });
  });

  describe('when a stream is freed and its ticket is held again', () => {
    it('starts the post times of the ticket again from the new hold', async () => {
      const databasePath = await createDatabasePath();
      const database = openProgressStore(databasePath);
      holdTicket(database, { stream: 1, ticketNumber: 38, ticketTitle: 'Scan music folders' });
      savePostsSeenAt(database, 38, '2020-01-01T00:00:00.000Z');

      freeStream(database, 1);
      holdTicket(database, { stream: 2, ticketNumber: 38, ticketTitle: 'Scan music folders' });
      const { seenAt } = readPostTimes(database, 38);
      database.close();

      expect(seenAt).not.toBe('2020-01-01T00:00:00.000Z');
    });
  });

  describe('when the database was made before streams had sessions', () => {
    it('opens it, and keeps its held tickets', async () => {
      const databasePath = await createDatabasePath();
      const databaseFolder = dirname(databasePath);
      mkdirSync(databaseFolder, { recursive: true });
      const olderDatabase = new DatabaseSync(databasePath);
      olderDatabase.exec(`
        CREATE TABLE held_tickets (
          stream INTEGER PRIMARY KEY,
          ticket_number INTEGER NOT NULL UNIQUE,
          ticket_title TEXT NOT NULL
        );
        INSERT INTO held_tickets VALUES (4, 38, 'Scan music folders');
      `);
      olderDatabase.close();

      const database = openProgressStore(databasePath);
      const heldTickets = listHeldTickets(database);
      const sessions = listStreamSessions(database);
      database.close();

      expect(heldTickets).toEqual([
        { stream: 4, ticketNumber: 38, ticketTitle: 'Scan music folders' },
      ]);
      expect(sessions).toEqual([]);
    });
  });

  describe('when a harness script runs in the clone of a stream', () => {
    it('reads the progress of the original copy', async () => {
      const databasePath = await createDatabasePath();
      const originalFolder = resolve(databasePath, '../..');
      const database = openProgressStore(databasePath);
      holdTicket(database, { stream: 3, ticketNumber: 38, ticketTitle: 'Scan music folders' });
      database.close();
      const codeFolder = resolve(import.meta.dirname, '../../..');
      const scriptPath = 'tools/harness/run-harness-status.script.ts';
      const claudePath = await createFakeProgram('claude', "echo '[]'");
      const psPath = await createFakeProgram('ps', 'true');
      const environment = {
        ...process.env,
        PATH: `${dirname(claudePath)}:${dirname(psPath)}:${process.env.PATH}`,
        RUN_MY_DAY_HARNESS_FOLDER: originalFolder,
      };

      const output = execFileSync('node_modules/.bin/tsx', [scriptPath], {
        cwd: codeFolder,
        env: environment,
        encoding: 'utf8',
        timeout: 4000,
      });

      expect(output).toContain('Stream 3 on the Mac mini: #38 Scan music folders');
    });
  });

  describe('when a harness script takes the clone of a stream as the original copy', () => {
    it('refuses, and names the clone', () => {
      const codeFolder = resolve(import.meta.dirname, '../../..');
      const cloneFolder = '/repositories/run-my-day-app-stream-2';
      const environment = { ...process.env, RUN_MY_DAY_HARNESS_FOLDER: cloneFolder };

      const run = spawnSync(
        'node_modules/.bin/tsx',
        ['tools/harness/run-harness-status.script.ts'],
        { cwd: codeFolder, env: environment, encoding: 'utf8', timeout: 4000 }
      );

      expect(run.status).toBe(1);
      expect(run.stderr).toBe(
        `${cloneFolder} is the clone of a work stream. Run the harness from the original copy.\n`
      );
    });
  });

  describe('when a stream is freed', () => {
    it('no longer holds its ticket, and the ticket it held is returned', async () => {
      const databasePath = await createDatabasePath();
      const database = openProgressStore(databasePath);
      holdTicket(database, {
        stream: 1,
        ticketNumber: 267,
        ticketTitle: 'Show the same task details',
      });
      holdTicket(database, { stream: 3, ticketNumber: 38, ticketTitle: 'Scan music folders' });

      const freed = freeStream(database, 1);
      const heldTickets = listHeldTickets(database);
      database.close();

      expect(freed).toEqual({
        stream: 1,
        ticketNumber: 267,
        ticketTitle: 'Show the same task details',
      });
      expect(heldTickets).toEqual([
        { stream: 3, ticketNumber: 38, ticketTitle: 'Scan music folders' },
      ]);
    });
  });
});
