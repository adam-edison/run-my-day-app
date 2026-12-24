import { describe, expect, it } from 'vitest';

import { startHarness } from '../../harness/start-harness';
import { stopHarness } from '../../harness/stop-harness';
import { checkStreams } from '../../harness/stream-check';
import { addContainer, changeComputers, listParts } from '../_fixtures/harness/containers';
import { createHarness } from '../_fixtures/harness/harness';
import { makeBuildOrder } from '../_fixtures/harness/project-items';

const BOTH_COMPUTERS = { macMini: 1, macBookPro: 1 };
const ENDED_PID = '4199999';

describe('cleaning up the containers of the harness', () => {
  describe('when a test container outlives its run', () => {
    it('removes it at the next check, and never one of a run that still goes', async () => {
      const harness = await createHarness(makeBuildOrder({}), BOTH_COMPUTERS);
      await startHarness(harness);
      const own = { 'run-my-day.harness': harness.repositoryFolder };
      await addContainer(harness, 'macMini', {
        name: 'old-run',
        labels: { ...own, 'run-my-day.test-run': ENDED_PID },
      });
      await addContainer(harness, 'macMini', {
        name: 'current-run',
        labels: { ...own, 'run-my-day.test-run': String(process.pid) },
      });

      const lines = await checkStreams(harness);

      expect(lines).toEqual(['Leftover containers removed on the Mac mini: 1']);
      expect(await listParts(harness, 'macMini', 'container')).toEqual(['current-run']);
    });
  });

  describe('when a container has no label of this harness', () => {
    it('keeps it at a check and at a stop', async () => {
      const harness = await createHarness(makeBuildOrder({}), BOTH_COMPUTERS);
      await startHarness(harness);
      await addContainer(harness, 'macMini', { name: 'my-own', labels: {} });
      await addContainer(harness, 'macMini', {
        name: 'other-harness',
        labels: { 'run-my-day.harness': '/other', 'run-my-day.test-run': ENDED_PID },
      });

      const lines = await checkStreams(harness);
      await stopHarness(harness);

      expect(lines).toEqual([]);
      expect(await listParts(harness, 'macMini', 'container')).toEqual(['my-own', 'other-harness']);
    });
  });

  describe('when the harness stops during a test run on each computer', () => {
    it('ends both runs', async () => {
      const harness = await createHarness(makeBuildOrder({}), BOTH_COMPUTERS);
      await startHarness(harness);
      const labels = {
        'run-my-day.harness': harness.repositoryFolder,
        'run-my-day.test-run': String(process.pid),
      };
      await addContainer(harness, 'macMini', { name: 'first-run', labels });
      await addContainer(harness, 'macBookPro', { name: 'second-run', labels });

      await stopHarness(harness);

      expect(await listParts(harness, 'macMini', 'container')).toEqual([]);
      expect(await listParts(harness, 'macBookPro', 'container')).toEqual([]);
    });
  });

  describe('when the Mac mini is away at a check', () => {
    it('gives the reason, and goes on with the check', async () => {
      const harness = await createHarness(makeBuildOrder({}), BOTH_COMPUTERS);
      await startHarness(harness);
      await addContainer(harness, 'macMini', { name: 'my-own', labels: {} });
      await changeComputers(harness, { 'macMini/off': '' });

      const lines = await checkStreams(harness);

      expect(lines).toEqual([
        'Leftover containers were not checked. The Mac mini cannot be reached over SSH: ' +
          'ssh: connect to host mac-mini port 22: Operation timed out',
      ]);
    });
  });

  describe('when Docker hangs on the Mac mini at a check', () => {
    it('gives up after the short time limit, and names the computer', async () => {
      const harness = await createHarness(makeBuildOrder({}), BOTH_COMPUTERS);
      await startHarness(harness);
      await addContainer(harness, 'macMini', { name: 'my-own', labels: {} });
      await changeComputers(harness, { 'macMini/docker-hangs': '' });
      const quickShell = { path: 'bash', timeoutMilliseconds: 2000 };

      const lines = await checkStreams({ ...harness, quickShell });

      expect(lines).toEqual([
        'Leftover containers were not checked. The Mac mini did not answer within 2 seconds',
      ]);
    });
  });

  describe('when another command already removes the same container', () => {
    it('counts the container as removed', async () => {
      const harness = await createHarness(makeBuildOrder({}), BOTH_COMPUTERS);
      await startHarness(harness);
      const labels = {
        'run-my-day.harness': harness.repositoryFolder,
        'run-my-day.test-run': ENDED_PID,
      };
      await addContainer(harness, 'macMini', { name: 'old-run', labels });
      await changeComputers(harness, { 'macMini/removal-is-busy': '' });

      const lines = await checkStreams(harness);

      expect(lines).toEqual(['Leftover containers removed on the Mac mini: 1']);
    });
  });
});
