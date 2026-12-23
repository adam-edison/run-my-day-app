import { describe, expect, it } from 'vitest';

import { freeStreamByNumber } from '../../harness/harness';
import { openStreamApp } from '../../harness/open-app';
import { startHarness } from '../../harness/start-harness';
import { stopHarness } from '../../harness/stop-harness';
import { checkStreams } from '../../harness/stream-check';
import {
  changeComputers,
  listContainerCalls,
  listDatabases,
  listParts,
} from '../_fixtures/harness/containers';
import { startWithTickets } from '../_fixtures/harness/started-harness';

const ON_MAC_MINI = { macMini: 4, macBookPro: 0 };
const TIMEOUT_MILLISECONDS = 15_000;

describe('removing the app copy of a stream', { timeout: TIMEOUT_MILLISECONDS }, () => {
  describe('when the stream is freed', () => {
    it('removes its app and data, and leaves the app of the other stream alone', async () => {
      const harness = await startWithTickets(
        { 38: 'Scan folders', 267: 'Show tasks' },
        ON_MAC_MINI
      );
      await openStreamApp(harness, '1');
      await openStreamApp(harness, '2');

      const result = await freeStreamByNumber(harness, '1');

      const containers = await listParts(harness, 'macMini', 'container');
      const volumes = await listParts(harness, 'macMini', 'volume');
      const networks = await listParts(harness, 'macMini', 'network');
      expect(result).toBe('Stream 1 is free. It held #38.');
      expect(containers).toHaveLength(3);
      expect(containers.every(name => name.startsWith('run-my-day-app-2-'))).toBe(true);
      expect(volumes.filter(name => name.startsWith('run-my-day-app-1-'))).toEqual([]);
      expect(volumes.filter(name => name.startsWith('run-my-day-app-2-'))).toHaveLength(2);
      expect(networks).toHaveLength(1);
    });

    it('frees the stream even when the Mac mini is away', async () => {
      const harness = await startWithTickets(
        { 38: 'Scan folders', 267: 'Show tasks' },
        ON_MAC_MINI
      );
      await openStreamApp(harness, '1');
      await changeComputers(harness, { 'macMini/off': '' });

      const result = await freeStreamByNumber(harness, '1');

      expect(result).toContain('Stream 1 is free. It held #38.\nIts app copy was not removed.');
    });
  });

  describe('when the harness stops', () => {
    it('stops the app and its share, and keeps its data for the next time', async () => {
      const harness = await startWithTickets(
        { 38: 'Scan folders', 267: 'Show tasks' },
        ON_MAC_MINI
      );
      await openStreamApp(harness, '1');
      const volumesBefore = await listParts(harness, 'macMini', 'volume');

      await stopHarness(harness);

      const calls = await listContainerCalls(harness);
      expect(await listParts(harness, 'macMini', 'container')).toEqual([]);
      expect(await listParts(harness, 'macMini', 'volume')).toEqual(volumesBefore);
      expect(calls).toContain('tailscale serve --https=4243 off ');
    });
  });

  describe('when the stream changes its computer', () => {
    it('opens with a new database there, and with another new one after it changes back', async () => {
      const harness = await startWithTickets(
        { 38: 'Scan folders', 267: 'Show tasks' },
        ON_MAC_MINI
      );
      await openStreamApp(harness, '1');
      const [firstDatabase] = await listDatabases(harness, 'macMini');

      await startHarness(harness, '0,4');
      await openStreamApp(harness, '1');
      const [secondDatabase] = await listDatabases(harness, 'macBookPro');
      await startHarness(harness, '4,0');
      await openStreamApp(harness, '1');
      const macMiniDatabases = await listDatabases(harness, 'macMini');

      expect(secondDatabase).not.toBe(firstDatabase);
      expect(macMiniDatabases).toHaveLength(1);
      expect(macMiniDatabases).not.toContain(firstDatabase);
    });
  });

  describe('when a start moves every stream away from the Mac mini', () => {
    it('removes the old app copy there, and then leaves that computer alone', async () => {
      const harness = await startWithTickets({ 38: 'Scan folders' }, ON_MAC_MINI);
      await openStreamApp(harness, '1');

      await startHarness(harness, '0,4');

      const callsAfterStart = await listContainerCalls(harness);
      await checkStreams(harness);
      await stopHarness(harness);
      const calls = await listContainerCalls(harness);
      expect(await listParts(harness, 'macMini', 'container')).toEqual([]);
      expect(await listDatabases(harness, 'macMini')).toEqual([]);
      expect(calls.slice(callsAfterStart.length).filter(call => call === 'ssh')).toEqual([]);
    });

    it('starts without the Mac mini, and a stop still names it while the app runs there', async () => {
      const harness = await startWithTickets({ 38: 'Scan folders' }, ON_MAC_MINI);
      await openStreamApp(harness, '1');
      await changeComputers(harness, { 'macMini/off': '' });

      const result = await startHarness(harness, '0,4');
      const stop = stopHarness(harness);

      await expect(stop).rejects.toThrow('The tests and app copies on the Mac mini did not stop.');
      expect(result).toContain('Stream 1 on the MacBook Pro: already running #38 Scan folders');
      expect(result).toContain('The Mac mini still holds containers of old work.');
    });
  });

  describe('when a stopped app copy stays on a Mac mini that goes away', () => {
    it('stops the harness without an error', async () => {
      const harness = await startWithTickets({ 38: 'Scan folders' }, ON_MAC_MINI);
      await openStreamApp(harness, '1');
      await stopHarness(harness);
      await changeComputers(harness, { 'macMini/off': '' });
      await startHarness(harness, '0,4');

      const result = await stopHarness(harness);

      expect(result).toContain('Every stream has stopped.');
    });
  });
});
