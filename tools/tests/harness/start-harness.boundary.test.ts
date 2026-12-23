import { existsSync } from 'node:fs';
import { mkdir, readFile, readlink, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { startHarness } from '../../harness/start-harness';
import { stopHarness } from '../../harness/stop-harness';
import {
  changeFakeSession,
  createHarness,
  distrustFolder,
  endLaunchFailures,
  failLaunchesLate,
  findFakeSession,
  listClaudeCalls,
  listFakeSessions,
  printTickets,
  trustFolder,
} from '../_fixtures/harness/harness';

describe('starting the harness', () => {
  describe('when two tickets fit and no clone exists', () => {
    it('creates four clones with their packages, and starts one session per ticket', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders', 267: 'Show tasks' }));

      const result = await startHarness(harness);

      const clones = [1, 2, 3, 4].map(stream => `${harness.cloneFolderPrefix}${stream}`);
      const hasFiles = clones.map(folder => existsSync(join(folder, 'README.md')));
      const hasPackages = clones.map(folder => existsSync(join(folder, 'node_modules')));
      const sessions = await listFakeSessions(harness);
      expect(result).toContain(
        'Stream 1: started #38 Scan folders\nStream 2: started #267 Show tasks\n' +
          'Stream 3: free\nStream 4: free\nNothing more picked. Nothing in "3. Alpha 0" fits.'
      );
      expect(hasFiles).toEqual([true, true, true, true]);
      expect(hasPackages).toEqual([true, true, true, true]);
      expect(sessions.map(session => session.name)).toEqual([
        '#267 Show tasks',
        '#38 Scan folders',
      ]);
    });

    it('turns Remote Control on, names the ticket, and tags the session', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));

      await startHarness(harness);

      const [launch = []] = await listClaudeCalls(harness, '--bg');
      const settings = JSON.parse(launch[6] ?? '') as { env: Record<string, string> };
      expect(launch.slice(0, 5)).toEqual([
        '--bg',
        '--remote-control',
        '#38 Scan folders',
        '--name',
        '#38 Scan folders',
      ]);
      expect(launch[7]).toBe('/next-ticket 38');
      expect(settings.env).toEqual({
        RUN_MY_DAY_STREAM_TAG: expect.stringMatching(/^[\w-]{36}$/) as string,
        RUN_MY_DAY_HARNESS_FOLDER: harness.repositoryFolder,
        DOPPLER_PROJECT: 'run-my-day',
        DOPPLER_CONFIG: 'dev',
      });
    });
  });

  describe('when a clone holds uncommitted work', () => {
    it('keeps that work', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));
      await startHarness(harness);
      const changedFile = `${harness.cloneFolderPrefix}1/README.md`;
      await writeFile(changedFile, 'Unfinished work\n');
      await stopHarness(harness);

      await startHarness(harness);

      expect(await readFile(changedFile, 'utf8')).toBe('Unfinished work\n');
    });
  });

  describe('when the harness already runs', () => {
    it('starts no second session', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));
      await startHarness(harness);

      const result = await startHarness(harness);

      const sessions = await listFakeSessions(harness);
      expect(result).toContain('Stream 1: already running #38 Scan folders');
      expect(sessions).toHaveLength(1);
    });
  });

  describe('when a session was stopped in the middle of work', () => {
    it('continues the same session, and tells it to go on', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));
      await startHarness(harness);
      const { sessionId } = await findFakeSession(harness, '#38 Scan folders');
      await stopHarness(harness);

      const result = await startHarness(harness);

      const [, resume] = await listClaudeCalls(harness, '--bg');
      const message = 'Continue the work that the restart interrupted.';
      expect(result).toContain('Stream 1: resumed #38 Scan folders');
      expect(resume).toEqual(['--bg', '--resume', sessionId, message]);
    });
  });

  describe('when a session was stopped while it waited', () => {
    it('continues the same session without a message', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));
      await startHarness(harness);
      await changeFakeSession(harness, '#38 Scan folders', { state: 'blocked' });
      const { sessionId } = await findFakeSession(harness, '#38 Scan folders');
      await stopHarness(harness);

      await startHarness(harness);

      const [, resume] = await listClaudeCalls(harness, '--bg');
      expect(resume).toEqual(['--bg', '--resume', sessionId]);
    });
  });

  describe('when a launch starts a session but then fails', () => {
    it('continues with that session at the next start, and opens no second one', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));
      await failLaunchesLate(harness);
      const firstResult = await startHarness(harness);
      await endLaunchFailures(harness);

      const nextResult = await startHarness(harness);

      expect(firstResult).toContain('claude failed: Background service did not respond');
      expect(nextResult).toContain('Stream 1: already running #38 Scan folders');
      expect(await listFakeSessions(harness)).toHaveLength(1);
    });

    it('stops that session when the harness stops', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));
      await failLaunchesLate(harness);
      await startHarness(harness);

      await stopHarness(harness);

      const session = await findFakeSession(harness, '#38 Scan folders');
      expect(session.state).toBe('stopped');
    });
  });

  describe('when nobody has trusted one clone yet', () => {
    it('says what to do there, starts the other stream, and starts the first one next time', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders', 267: 'Show tasks' }));
      await distrustFolder(harness, 'stream-1');

      const result = await startHarness(harness);

      expect(result).toMatch(
        /Stream 1: #38 Scan folders, but it did not start\. claude failed: Workspace not trusted\./
      );
      expect(result).toContain('Stream 2: started #267 Show tasks');

      await trustFolder(harness, 'stream-1');
      const nextResult = await startHarness(harness);

      expect(nextResult).toContain('Stream 1: started #38 Scan folders');
      expect(nextResult).toContain('Stream 2: already running #267 Show tasks');
    });
  });

  describe('when claude is missing', () => {
    it('says so for the stream that needs it', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));
      const claude = { path: '/missing/claude', timeoutMilliseconds: 1000 };

      const result = await startHarness({ ...harness, claude });

      expect(result).toContain(
        'Stream 1: #38 Scan folders, but it did not start. ' +
          'claude is not installed, or is not on the PATH'
      );
    });
  });

  describe('when the build order cannot be read', () => {
    it('still resumes the ticket that a stream holds, and gives the reason', async () => {
      const harness = await createHarness(printTickets({ 38: 'Scan folders' }));
      await startHarness(harness);
      await stopHarness(harness);
      const gh = { path: 'false', timeoutMilliseconds: 1000 };

      const result = await startHarness({ ...harness, gh });

      expect(result).toContain('Stream 1: resumed #38 Scan folders');
      expect(result).toContain('Nothing more picked. Cannot read the build order with gh');
    });
  });

  describe('when the personal skills folder has no reconnect skill', () => {
    it('links the skill there', async () => {
      const harness = await createHarness(printTickets({}));

      await startHarness(harness);

      const target = await readlink(join(harness.personalSkillsFolder, 'harness-reconnect'));
      expect(target).toBe(join(harness.repositoryFolder, '.agents/skills/harness-reconnect'));
    });
  });

  describe('when the personal skills folder has another skill of that name', () => {
    it('keeps it, and says so', async () => {
      const harness = await createHarness(printTickets({}));
      const linkPath = join(harness.personalSkillsFolder, 'harness-reconnect');
      await mkdir(harness.personalSkillsFolder);
      await symlink('/another/skill', linkPath);

      const result = await startHarness(harness);

      expect(await readlink(linkPath)).toBe('/another/skill');
      expect(result).toContain(`${linkPath} is not the harness's skill, and was kept`);
    });
  });
});
