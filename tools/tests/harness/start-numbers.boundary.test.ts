import { describe, expect, it } from 'vitest';

import { startHarness } from '../../harness/start-harness';
import { stopHarness } from '../../harness/stop-harness';
import { checkStreams } from '../../harness/stream-check';
import { changeComputers, listContainerCalls } from '../_fixtures/harness/containers';
import {
  changeBuildOrder,
  createHarness,
  findFakeSession,
  listFakeSessions,
  printTickets,
} from '../_fixtures/harness/harness';

const ON_MAC_MINI = { macMini: 4, macBookPro: 0 };
const TWO_TICKETS = { 38: 'Scan folders', 267: 'Show tasks' };

describe('starting the harness with stream numbers', () => {
  describe('when the start names no numbers', () => {
    it('uses the default numbers of the settings file', async () => {
      const harness = await createHarness(printTickets({}), { macMini: 2, macBookPro: 1 });

      const result = await startHarness(harness);

      expect(result).toContain(
        'Stream 1 on the Mac mini: free\n' +
          'Stream 2 on the Mac mini: free\n' +
          'Stream 3 on the MacBook Pro: free\n' +
          'Nothing more picked.'
      );
    });
  });

  describe('when the start names 4,2', () => {
    it('puts streams 1 to 4 on the Mac mini, and streams 5 and 6 on the MacBook Pro', async () => {
      const harness = await createHarness(printTickets({}), ON_MAC_MINI);

      const result = await startHarness(harness, '4,2');

      expect(result).toContain('Stream 4 on the Mac mini: free\nStream 5 on the MacBook Pro: free');
      expect(result).toContain('Stream 6 on the MacBook Pro: free\nNothing more picked.');
    });
  });

  describe('when the start names 0,4', () => {
    it('never calls ssh', async () => {
      const harness = await createHarness(printTickets(TWO_TICKETS), ON_MAC_MINI);

      const result = await startHarness(harness, '0,4');

      const calls = await listContainerCalls(harness);
      expect(result).toContain('Stream 1 on the MacBook Pro: started #38 Scan folders');
      expect(calls.filter(call => call.startsWith('ssh'))).toEqual([]);
    });
  });

  describe('when the numbers are wrong', () => {
    it('refuses them, and starts nothing', async () => {
      const harness = await createHarness(printTickets(TWO_TICKETS));

      const start = startHarness(harness, '5,4');

      await expect(start).rejects.toThrow('The harness runs at most 8 streams, not 9.');
      expect(await listFakeSessions(harness)).toEqual([]);
    });
  });

  describe('when a start has fewer streams than before', () => {
    it('keeps the ticket of the stream above the number, stops it, and names it', async () => {
      const harness = await createHarness(printTickets(TWO_TICKETS));
      await startHarness(harness, '0,2');

      const result = await startHarness(harness, '0,1');
      const checkLines = await checkStreams(harness);

      const session = await findFakeSession(harness, '#267 Show tasks');
      expect(result).toContain(
        'Stream 1 on the MacBook Pro: already running #38 Scan folders\n' +
          'Stream 2 does not run, because the harness has 1 stream now. It keeps #267 Show tasks'
      );
      expect(session.state).toBe('stopped');
      expect(checkLines).toEqual([]);
    });

    it('continues that stream when a later start has a place for it', async () => {
      const harness = await createHarness(printTickets(TWO_TICKETS));
      await startHarness(harness, '0,2');
      await startHarness(harness, '0,1');

      const result = await startHarness(harness, '0,2');

      expect(result).toContain('Stream 2 on the MacBook Pro: resumed #267 Show tasks');
    });
  });

  describe('when the check gives a free stream a ticket', () => {
    it('uses the numbers of the last start', async () => {
      const harness = await createHarness(printTickets({}));
      await startHarness(harness, '0,1');
      await changeBuildOrder(harness, TWO_TICKETS);

      const lines = await checkStreams(harness);

      expect(lines).toEqual(['Stream 1 on the MacBook Pro: started #38 Scan folders']);
    });
  });
});

describe('starting streams on the Mac mini', () => {
  describe('when SSH cannot reach it', () => {
    it('says so, and starts no session on either computer', async () => {
      const harness = await createHarness(printTickets(TWO_TICKETS), ON_MAC_MINI);
      await changeComputers(harness, { 'macMini/off': '' });

      const start = startHarness(harness, '1,1');

      await expect(start).rejects.toThrow(
        'The Mac mini cannot be reached over SSH: ' +
          'ssh: connect to host mac-mini port 22: Operation timed out'
      );
      expect(await listFakeSessions(harness)).toEqual([]);
    });
  });

  describe('when Docker does not answer there', () => {
    it('says that Docker does not run there, and starts nothing', async () => {
      const harness = await createHarness(printTickets(TWO_TICKETS), ON_MAC_MINI);
      await changeComputers(harness, { 'macMini/docker-off': '' });

      const start = startHarness(harness);

      await expect(start).rejects.toThrow('Docker does not run on the Mac mini.');
      expect(await listFakeSessions(harness)).toEqual([]);
    });
  });

  describe('when Doppler has no token there', () => {
    it('says so, and starts nothing', async () => {
      const harness = await createHarness(printTickets(TWO_TICKETS), ON_MAC_MINI);
      await changeComputers(harness, { 'macMini/doppler-off': '' });

      const start = startHarness(harness);

      await expect(start).rejects.toThrow(
        'The Mac mini cannot read the development settings from Doppler. ' +
          'A command on the Mac mini failed: Doppler Error: you must provide a token.'
      );
      expect(await listFakeSessions(harness)).toEqual([]);
    });
  });

  describe('when it has less than 10 GB of free disk space', () => {
    it('warns, and starts the streams', async () => {
      const harness = await createHarness(printTickets(TWO_TICKETS), ON_MAC_MINI);
      await changeComputers(harness, { 'free-kilobytes': '9437184' });

      const result = await startHarness(harness);

      expect(result).toContain('Stream 1 on the Mac mini: started #38 Scan folders');
      expect(result).toContain('Warning: the Mac mini has only 9.0 GB of free disk space.');
    });
  });

  describe('when it can be used', () => {
    it('starts the sessions on the MacBook Pro, and gives no warning', async () => {
      const harness = await createHarness(printTickets(TWO_TICKETS), ON_MAC_MINI);

      const result = await startHarness(harness);

      const sessions = await listFakeSessions(harness);
      expect(sessions.map(session => session.name)).toEqual([
        '#267 Show tasks',
        '#38 Scan folders',
      ]);
      expect(result).not.toContain('Warning');
    });
  });

  describe('when it goes away before a stop', () => {
    it('stops the sessions, and names the computer that still has containers', async () => {
      const harness = await createHarness(printTickets(TWO_TICKETS), ON_MAC_MINI);
      await startHarness(harness);
      await changeComputers(harness, { 'macMini/off': '' });

      const stop = stopHarness(harness);

      await expect(stop).rejects.toThrow('The tests and app copies on the Mac mini did not stop.');
      const sessions = await listFakeSessions(harness);
      expect(sessions.map(session => session.state)).toEqual(['stopped', 'stopped']);
    });
  });
});
