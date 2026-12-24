import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { openStreamApp } from '../../harness/open-app';
import { withProgressStore } from '../../harness/progress-store';
import { listStreamSessions } from '../../harness/session-store';
import { startHarness } from '../../harness/start-harness';
import { stopHarness } from '../../harness/stop-harness';
import { changeComputers } from '../_fixtures/harness/containers';
import { createHarness, listFakeSessions } from '../_fixtures/harness/harness';
import { makeBuildOrder } from '../_fixtures/harness/project-items';

const ON_MAC_MINI = { macMini: 4, macBookPro: 0 };
const TWO_TICKETS = { 38: 'Scan folders', 267: 'Show tasks' };

describe('starting streams on the Mac mini', () => {
  describe('when SSH cannot reach it', () => {
    it('says so, and starts no session on either computer', async () => {
      const harness = await createHarness(makeBuildOrder(TWO_TICKETS), ON_MAC_MINI);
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
      const harness = await createHarness(makeBuildOrder(TWO_TICKETS), ON_MAC_MINI);
      await changeComputers(harness, { 'macMini/docker-off': '' });

      const start = startHarness(harness);

      await expect(start).rejects.toThrow('Docker does not run on the Mac mini.');
      expect(await listFakeSessions(harness)).toEqual([]);
    });
  });

  describe('when Doppler has no token there', () => {
    it('says so, and starts nothing', async () => {
      const harness = await createHarness(makeBuildOrder(TWO_TICKETS), ON_MAC_MINI);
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
      const harness = await createHarness(makeBuildOrder(TWO_TICKETS), ON_MAC_MINI);
      await changeComputers(harness, { 'free-kilobytes': '9437184' });

      const result = await startHarness(harness);

      expect(result).toContain('Stream 1 on the Mac mini: started #38 Scan folders');
      expect(result).toContain('Warning: the Mac mini has only 9.0 GB of free disk space.');
    });
  });

  describe('when it can be used', () => {
    it('starts the sessions on the MacBook Pro, and gives no warning', async () => {
      const harness = await createHarness(makeBuildOrder(TWO_TICKETS), ON_MAC_MINI);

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
    it('stops every session, the one that asks for it included, and names the computer', async () => {
      const harness = await createHarness(makeBuildOrder(TWO_TICKETS), ON_MAC_MINI);
      await startHarness(harness);
      await openStreamApp(harness, '1');
      await changeComputers(harness, { 'macMini/off': '' });
      const sessionsBefore = withProgressStore(harness.databasePath, listStreamSessions);
      const ownTag = sessionsBefore.find(session => session.stream === 1)?.tag;
      vi.stubEnv('RUN_MY_DAY_STREAM_TAG', ownTag);
      onTestFinished(() => {
        vi.unstubAllEnvs();
      });

      const stop = stopHarness(harness);

      await expect(stop).rejects.toThrow('The tests and app copies on the Mac mini did not stop.');
      const sessions = await listFakeSessions(harness);
      expect(sessions.map(session => session.state)).toEqual(['stopped', 'stopped']);
    });
  });
});
