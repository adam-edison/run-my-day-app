import { describe, expect, it } from 'vitest';

import { withProgressStore } from '../../harness/progress-store';
import { startHarness } from '../../harness/start-harness';
import { stopHarness } from '../../harness/stop-harness';
import { checkStreams } from '../../harness/stream-check';
import { makeGitHubComment, readLastMessage, startIdleStreams } from '../_fixtures/harness/github';
import {
  answerGitHub,
  changeFakeSession,
  createHarness,
  distrustFolder,
  endLaunchFailures,
  failLaunchesLate,
  findFakeSession,
  listClaudeCalls,
  listFakeSessions,
  trustFolder,
} from '../_fixtures/harness/harness';
import { makeBuildOrder } from '../_fixtures/harness/project-items';
import {
  chooseSessionOptions,
  listRunningFakeSessions,
} from '../_fixtures/harness/session-options';

const SESSION_NAME = '#38 Scan folders';

describe('choosing the model and the effort level of the streams', () => {
  describe('when the settings changed while a stream was stopped', () => {
    it.each([
      { model: 'sonnet', effort: 'high' },
      { model: 'opus', effort: 'low' },
    ] as const)(
      'continues its conversation in a copy with $model and $effort',
      async ({ model, effort }) => {
        const harness = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
        await startHarness(harness);
        const { sessionId } = await findFakeSession(harness, SESSION_NAME);
        await stopHarness(harness);

        const result = await startHarness(chooseSessionOptions(harness, { model, effort }));

        const launches = await listClaudeCalls(harness, '--bg');
        const running = await listRunningFakeSessions(harness);
        expect(result).toContain('Stream 1 on the MacBook Pro: resumed #38 Scan folders');
        expect(launches.at(-1)?.slice(0, 3)).toEqual(['--bg', '--resume', sessionId]);
        expect(launches.at(-1)?.at(-1)).toBe(
          'Continue the work that the restart interrupted. ' +
            'The harness wrote this message, and not the developer.'
        );
        expect(running).toMatchObject([{ name: SESSION_NAME, model, effort }]);
      }
    );

    it('keeps the copy at the next start with the same settings', async () => {
      const harness = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      await startHarness(harness);
      await stopHarness(harness);
      const changed = chooseSessionOptions(harness, { model: 'sonnet', effort: 'low' });
      await startHarness(changed);
      const [copy] = await listRunningFakeSessions(harness);
      await stopHarness(changed);

      await startHarness(changed);

      const running = await listRunningFakeSessions(harness);
      expect(running.map(({ sessionId }) => sessionId)).toEqual([copy?.sessionId]);
      expect(await listFakeSessions(harness)).toHaveLength(2);
    });

    it('gives the copy a new post from GitHub', async () => {
      const harness = await startIdleStreams({ 38: 'Scan folders' });
      await changeFakeSession(harness, SESSION_NAME, { pid: undefined, state: 'stopped' });
      const commentUrl = 'https://github.com/o/r/issues/38#issuecomment-4';
      answerGitHub(harness, {
        'issues/38/comments': [makeGitHubComment('developer', commentUrl)],
      });

      await checkStreams(chooseSessionOptions(harness, { model: 'sonnet', effort: 'low' }));

      const running = await listRunningFakeSessions(harness);
      expect(running).toMatchObject([{ model: 'sonnet', effort: 'low' }]);
      expect(await readLastMessage(harness)).toContain(`1. ${commentUrl}\n`);
    });
  });

  describe('when the settings changed while a stream runs', () => {
    it('leaves the stream alone', async () => {
      const harness = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      await startHarness(harness);

      const result = await startHarness(
        chooseSessionOptions(harness, { model: 'sonnet', effort: 'low' })
      );

      expect(result).toContain('Stream 1 on the MacBook Pro: already running #38 Scan folders');
      expect(await listFakeSessions(harness)).toMatchObject([{ model: 'opus', effort: 'high' }]);
    });
  });

  describe('when an older harness started the session, and saved no model', () => {
    it('continues its conversation in a copy with the model of the settings', async () => {
      const harness = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      await startHarness(harness);
      const { sessionId } = await findFakeSession(harness, SESSION_NAME);
      await stopHarness(harness);
      withProgressStore(harness.databasePath, database =>
        database.exec('DELETE FROM session_options')
      );

      await startHarness(harness);

      const launches = await listClaudeCalls(harness, '--bg');
      const running = await listRunningFakeSessions(harness);
      expect(launches.at(-1)?.slice(0, 3)).toEqual(['--bg', '--resume', sessionId]);
      expect(running).toMatchObject([{ model: 'opus', effort: 'high' }]);
      expect(running[0]?.sessionId).not.toBe(sessionId);
    });
  });

  describe('when a launch starts the copy but then fails', () => {
    it('continues with that copy at the next start, and opens no second one', async () => {
      const harness = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      await startHarness(harness);
      await stopHarness(harness);
      const changed = chooseSessionOptions(harness, { model: 'sonnet', effort: 'low' });
      await failLaunchesLate(harness);
      const failedResult = await startHarness(changed);
      await endLaunchFailures(harness);

      const nextResult = await startHarness(changed);

      expect(failedResult).toContain('claude failed: Background service did not respond');
      expect(nextResult).toContain('Stream 1 on the MacBook Pro: already running #38 Scan folders');
      expect(await listRunningFakeSessions(harness)).toMatchObject([{ model: 'sonnet' }]);
    });

    it('uses the first model again after the settings change back', async () => {
      const harness = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      await startHarness(harness);
      await stopHarness(harness);
      const changed = chooseSessionOptions(harness, { model: 'sonnet', effort: 'low' });
      await failLaunchesLate(harness);
      await startHarness(changed);
      await endLaunchFailures(harness);
      await startHarness(changed);
      await stopHarness(changed);

      await startHarness(harness);

      const running = await listRunningFakeSessions(harness);
      expect(running).toMatchObject([{ model: 'opus', effort: 'high' }]);
    });
  });

  describe('when the launch of the copy fails, and the old session has another name', () => {
    it('continues the conversation of the old session at the next start', async () => {
      const harness = await createHarness(makeBuildOrder({ 38: 'Scan folders' }));
      await startHarness(harness);
      const { sessionId } = await findFakeSession(harness, SESSION_NAME);
      await changeFakeSession(harness, SESSION_NAME, { name: 'My own name' });
      await stopHarness(harness);
      const changed = chooseSessionOptions(harness, { model: 'sonnet', effort: 'low' });
      await distrustFolder(harness, 'stream-1');
      const failedResult = await startHarness(changed);
      await trustFolder(harness, 'stream-1');

      await startHarness(changed);

      const launches = await listClaudeCalls(harness, '--bg');
      expect(failedResult).toContain('claude failed: Workspace not trusted.');
      expect(launches.at(-1)?.slice(0, 3)).toEqual(['--bg', '--resume', sessionId]);
    });
  });
});
