import { existsSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  freeStream,
  holdTicket,
  listHeldTickets,
  openProgressStore,
} from '../../harness/progress-store';
import { createDatabasePath } from '../_fixtures/harness/harness';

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
