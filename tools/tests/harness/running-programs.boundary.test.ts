import { describe, expect, it } from 'vitest';

import { freeStreamByNumber } from '../../harness/harness';
import { startHarness } from '../../harness/start-harness';
import { stopHarness } from '../../harness/stop-harness';
import { checkStreams } from '../../harness/stream-check';
import { changeFakeSession, createHarness, listClaudeCalls } from '../_fixtures/harness/harness';
import {
  listCheckPrograms,
  listGroupMembers,
  startOrphanWithChild,
  useRealPrograms,
} from '../_fixtures/harness/real-programs';
import { makeBuildOrder } from '../_fixtures/harness/project-items';

describe.skipIf(process.platform !== 'darwin')('the real programs of the harness', () => {
  describe('when a program and its child outlive their session', () => {
    it('stops both at the next check', async () => {
      const created = await createHarness(makeBuildOrder({}));
      const harness = await useRealPrograms(created);
      const groupId = await startOrphanWithChild({
        RUN_MY_DAY_STREAM_TAG: 'ended-session',
        RUN_MY_DAY_HARNESS_FOLDER: harness.repositoryFolder,
      });
      const membersBefore = await listGroupMembers(harness, groupId);

      const lines = await checkStreams(harness);

      expect(membersBefore).toHaveLength(2);
      expect(lines).toEqual(['Leftover programs stopped: 2']);
      expect(await listGroupMembers(harness, groupId)).toEqual([]);
    });
  });

  describe('when a program has no tag', () => {
    it('leaves it running through a check and a stop', async () => {
      const created = await createHarness(makeBuildOrder({}));
      const harness = await useRealPrograms(created);
      const groupId = await startOrphanWithChild({});

      await checkStreams(harness);
      await stopHarness(harness);

      expect(await listGroupMembers(harness, groupId)).toHaveLength(2);
    });
  });

  describe('when a program belongs to a session that the harness keeps', () => {
    it('leaves it running at a check, and stops it when the harness stops', async () => {
      const created = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      const harness = await useRealPrograms(created);
      await startHarness(harness);
      const [launch = []] = await listClaudeCalls(harness, '--bg');
      const settings = JSON.parse(launch[6] ?? '') as { env: Record<string, string> };
      const groupId = await startOrphanWithChild(settings.env);

      await checkStreams(harness);
      const membersAfterCheck = await listGroupMembers(harness, groupId);
      await stopHarness(harness);
      const membersAfterStop = await listGroupMembers(harness, groupId);

      expect(membersAfterCheck).toHaveLength(2);
      expect(membersAfterStop).toEqual([]);
    });
  });

  describe('when a session crashes in the middle of work', () => {
    it('stops its programs before the check wakes it', async () => {
      const created = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      const harness = await useRealPrograms(created);
      await startHarness(harness);
      const [launch = []] = await listClaudeCalls(harness, '--bg');
      const settings = JSON.parse(launch[6] ?? '') as { env: Record<string, string> };
      const groupId = await startOrphanWithChild(settings.env);
      await changeFakeSession(harness, '#38 Scan folders', { pid: undefined, startedAt: 0 });

      const lines = await checkStreams(harness);
      const membersAfterCheck = await listGroupMembers(harness, groupId);
      await stopHarness(harness);

      expect(lines).toEqual(['Stream 1: woken, because its session was not running']);
      expect(membersAfterCheck).toEqual([]);
    });
  });

  describe('when the stream that started a program is freed', () => {
    it('stops the program and its child', async () => {
      const created = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      const harness = await useRealPrograms(created);
      await startHarness(harness);
      const [launch = []] = await listClaudeCalls(harness, '--bg');
      const settings = JSON.parse(launch[6] ?? '') as { env: Record<string, string> };
      const groupId = await startOrphanWithChild(settings.env);

      await freeStreamByNumber(harness, '1');
      const membersAfterFree = await listGroupMembers(harness, groupId);
      await stopHarness(harness);

      expect(membersAfterFree).toEqual([]);
    });
  });

  describe('when the harness is started twice, then stopped', () => {
    it('runs one check program, and then none', async () => {
      const created = await createHarness(makeBuildOrder({}));
      const harness = await useRealPrograms(created);

      await startHarness(harness);
      const checksAfterFirstStart = await listCheckPrograms(harness);
      await startHarness(harness);
      const checksAfterSecondStart = await listCheckPrograms(harness);
      await stopHarness(harness);
      const checksAfterStop = await listCheckPrograms(harness);

      expect(checksAfterFirstStart).toHaveLength(1);
      expect(checksAfterSecondStart).toEqual(checksAfterFirstStart);
      expect(checksAfterStop).toEqual([]);
    });
  });
});
