import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { rm } from 'node:fs/promises';

import { describe, expect, it } from 'vitest';

import { startHarness } from '../../harness/start-harness';
import { checkStreams } from '../../harness/stream-check';
import { listContainerCalls } from '../_fixtures/harness/containers';
import {
  changeBuildOrder,
  createHarness,
  findFakeSession,
  listFakeSessions,
} from '../_fixtures/harness/harness';
import { createFakeProgram } from '../_fixtures/secret-values/secret-value-check';
import { makeBuildOrder } from '../_fixtures/harness/project-items';

const ON_MAC_MINI = { macMini: 4, macBookPro: 0 };
const TWO_TICKETS = { 38: 'Scan folders', 267: 'Show tasks' };

describe('starting the harness with stream numbers', () => {
  describe('when the start names no numbers', () => {
    it('uses the default numbers of the settings file', async () => {
      const harness = await createHarness(makeBuildOrder({}), { macMini: 2, macBookPro: 1 });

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
      const harness = await createHarness(makeBuildOrder({}), ON_MAC_MINI);

      const result = await startHarness(harness, '4,2');

      expect(result).toContain('Stream 4 on the Mac mini: free\nStream 5 on the MacBook Pro: free');
      expect(result).toContain('Stream 6 on the MacBook Pro: free\nNothing more picked.');
    });
  });

  describe('when the start names 0,4', () => {
    it('never calls ssh', async () => {
      const harness = await createHarness(makeBuildOrder(TWO_TICKETS), ON_MAC_MINI);

      const result = await startHarness(harness, '0,4');

      const calls = await listContainerCalls(harness);
      expect(result).toContain('Stream 1 on the MacBook Pro: started #38 Scan folders');
      expect(calls.filter(call => call.startsWith('ssh'))).toEqual([]);
    });
  });

  describe('when the numbers are wrong', () => {
    it('refuses them, and starts nothing', async () => {
      const harness = await createHarness(makeBuildOrder(TWO_TICKETS));

      const start = startHarness(harness, '5,4');

      await expect(start).rejects.toThrow('The harness runs at most 8 streams, not 9.');
      expect(await listFakeSessions(harness)).toEqual([]);
    });
  });

  describe('when a start has fewer streams than before', () => {
    it('keeps the ticket of the stream above the number, stops it, and names it', async () => {
      const harness = await createHarness(makeBuildOrder(TWO_TICKETS));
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

    it('stops the check first, so that the check cannot start the stream again', async () => {
      const harness = await createHarness(makeBuildOrder(TWO_TICKETS));
      await startHarness(harness, '0,2');
      const check = spawn('sleep', ['60']);
      const closed = once(check, 'close');
      const line = `${check.pid} 1 ${check.pid} node ${harness.check.scriptPath}`;
      const psPath = await createFakeProgram('ps', `echo '${line}'`);

      await startHarness({ ...harness, ps: { path: psPath, timeoutMilliseconds: 4000 } }, '0,1');

      const [, signal] = (await closed) as [number | null, string];
      expect(signal).toBe('SIGTERM');
    });

    it('starts even when the clone of that stream is gone', async () => {
      const harness = await createHarness(makeBuildOrder(TWO_TICKETS));
      await startHarness(harness, '0,2');
      await rm(`${harness.cloneFolderPrefix}2`, { recursive: true });

      const result = await startHarness(harness, '0,1');

      expect(result).toContain('It keeps #267 Show tasks');
      expect(result).not.toContain('still holds containers of old work');
    });

    it('continues that stream when a later start has a place for it', async () => {
      const harness = await createHarness(makeBuildOrder(TWO_TICKETS));
      await startHarness(harness, '0,2');
      await startHarness(harness, '0,1');

      const result = await startHarness(harness, '0,2');

      expect(result).toContain('Stream 2 on the MacBook Pro: resumed #267 Show tasks');
    });
  });

  describe('when the check gives a free stream a ticket', () => {
    it('uses the numbers of the last start', async () => {
      const harness = await createHarness(makeBuildOrder({}));
      await startHarness(harness, '0,1');
      changeBuildOrder(harness, TWO_TICKETS);

      const lines = await checkStreams(harness);

      expect(lines).toEqual(['Stream 1 on the MacBook Pro: started #38 Scan folders']);
    });
  });
});
