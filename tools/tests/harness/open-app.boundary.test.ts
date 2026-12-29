import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { openStreamApp } from '../../harness/open-app';
import { withProgressStore } from '../../harness/progress-store';
import { listStreamSessions } from '../../harness/session-store';
import {
  changeComputers,
  listContainerCalls,
  listParts,
  readPart,
} from '../_fixtures/harness/containers';
import { startWithTickets } from '../_fixtures/harness/started-harness';
import { runGit } from '../_fixtures/secret-scan-folders';

const ON_MAC_MINI = { macMini: 4, macBookPro: 0 };
const TIMEOUT_MILLISECONDS = 15_000;

describe('opening the app of a stream', { timeout: TIMEOUT_MILLISECONDS }, () => {
  describe('when the stream uses the Mac mini', () => {
    it('gives the Tailscale address, and creates the hand test account', async () => {
      const harness = await startWithTickets(
        { 38: 'Scan folders', 267: 'Show tasks' },
        ON_MAC_MINI
      );

      const result = await openStreamApp(harness, '1');

      const calls = await listContainerCalls(harness);
      const signUp = calls.find(call => call.includes('/api/auth/sign-up/email'));
      expect(result).toBe(
        'The app of #38 is open at https://mini.example.ts.net:4243/api/start-hand-test'
      );
      expect(calls).toContain('tailscale serve --bg --https=4243 3200 ');
      expect(signUp).toContain('"email":"hand-test@example.com"');
      expect(signUp).toContain('"password":"a-long-test-password"');
    });
  });

  describe('when the stream uses the MacBook Pro', () => {
    it('gives the Tailscale address, and never calls ssh', async () => {
      const harness = await startWithTickets(
        { 38: 'Scan folders', 267: 'Show tasks' },
        { macMini: 0, macBookPro: 4 }
      );

      const result = await openStreamApp(harness, '2');

      const calls = await listContainerCalls(harness);
      expect(result).toBe(
        'The app of #267 is open at https://mini.example.ts.net:4343/api/start-hand-test'
      );
      expect(calls).toContain('tailscale serve --bg --https=4343 3300 ');
      expect(calls.filter(call => call.startsWith('ssh'))).toEqual([]);
    });
  });

  describe('when the app opens again for the same ticket', () => {
    it('has the newest files, and keeps the database of the first time', async () => {
      const harness = await startWithTickets(
        { 38: 'Scan folders', 267: 'Show tasks' },
        ON_MAC_MINI
      );
      await openStreamApp(harness, '1');
      const volumesBefore = await listParts(harness, 'macMini', 'volume');
      await changeComputers(harness, { 'sign-up-status': '422' });
      await writeFile(`${harness.cloneFolderPrefix}1/README.md`, 'Newest text\n');

      const result = await openStreamApp(harness, '1');

      const containers = await listParts(harness, 'macMini', 'container');
      const app = containers.find(name => name.endsWith('-app')) ?? '';
      const command = await readPart(harness, 'macMini', `container/${app}/command`);
      expect(result).toContain('The app of #38 is open at');
      expect(await listParts(harness, 'macMini', 'volume')).toEqual(volumesBefore);
      expect(await readPart(harness, 'macMini', `container/${app}/files/app/README.md`)).toBe(
        'Newest text\n'
      );
      expect(containers).toHaveLength(3);
      expect(command).toContain('db:migrate');
    });
  });

  describe('when two programs open the same app at the same time', () => {
    it('opens it for the second program only after it is open for the first one', async () => {
      const harness = await startWithTickets(
        { 38: 'Scan folders', 267: 'Show tasks' },
        { macMini: 0, macBookPro: 4 }
      );

      const results = await Promise.all([openStreamApp(harness, '2'), openStreamApp(harness, '2')]);

      const calls = await listContainerCalls(harness);
      const steps = calls.flatMap(call => {
        const isCreation = call.includes('docker create') && call.includes('-app ');
        const isSignUp = call.includes('/api/auth/sign-up/email');
        return [...(isCreation ? ['created'] : []), ...(isSignUp ? ['open'] : [])];
      });
      expect(results).toEqual([
        'The app of #267 is open at https://mini.example.ts.net:4343/api/start-hand-test',
        'The app of #267 is open at https://mini.example.ts.net:4343/api/start-hand-test',
      ]);
      expect(steps).toEqual(['created', 'open', 'created', 'open']);
    });
  });

  describe('when the app starts', () => {
    it('answers on its published port through the entrance, and moves the server to another port', async () => {
      const harness = await startWithTickets(
        { 38: 'Scan folders', 267: 'Show tasks' },
        ON_MAC_MINI
      );

      await openStreamApp(harness, '1');

      const containers = await listParts(harness, 'macMini', 'container');
      const app = containers.find(name => name.endsWith('-app')) ?? '';
      const appCopyId = app.replace('run-my-day-app-1-', '').replace('-app', '');
      const command = await readPart(harness, 'macMini', `container/${app}/command`);
      const calls = await listContainerCalls(harness);
      const creation = calls.find(call => call.includes('docker create') && call.includes(app));
      const commit = runGit(`${harness.cloneFolderPrefix}1`, ['rev-parse', 'HEAD']).trim();
      expect(command.replaceAll('\\', '')).toContain(
        `{"port":3200,"appPort":3000,"appVersion":"${appCopyId}-${commit}","startPath":"/api/start-hand-test"}`
      );
      expect(creation).toContain('--publish 127.0.0.1:3200:3200 ');
      expect(creation).toContain('--env PORT=3000 ');
    });
  });

  describe('when the ticket has its own worktree in the clone', () => {
    it('opens the app with the files of that worktree', async () => {
      const harness = await startWithTickets(
        { 38: 'Scan folders', 267: 'Show tasks' },
        ON_MAC_MINI
      );
      const cloneFolder = `${harness.cloneFolderPrefix}1`;
      const worktreeFolder = join(cloneFolder, 'worktrees/38');
      runGit(cloneFolder, ['worktree', 'add', '--quiet', '-b', '38-scan-folders', worktreeFolder]);
      await writeFile(join(worktreeFolder, 'README.md'), 'Worktree text\n');

      await openStreamApp(harness, '1');

      const containers = await listParts(harness, 'macMini', 'container');
      const app = containers.find(name => name.endsWith('-app')) ?? '';
      expect(await readPart(harness, 'macMini', `container/${app}/files/app/README.md`)).toBe(
        'Worktree text\n'
      );
    });
  });

  describe('when the app does not start', () => {
    it('gives its last lines', async () => {
      const harness = await startWithTickets(
        { 38: 'Scan folders', 267: 'Show tasks' },
        ON_MAC_MINI
      );
      await changeComputers(harness, { 'app-does-not-answer': '', 'macMini/app-fails': '' });

      const open = openStreamApp(harness, '1');

      await expect(open).rejects.toThrow(
        'The app copy did not start. Its last lines are:\nThe web build failed'
      );
    });
  });

  describe('when a stream opens its own app without a number', () => {
    it('opens the app of that stream', async () => {
      const harness = await startWithTickets(
        { 38: 'Scan folders', 267: 'Show tasks' },
        ON_MAC_MINI
      );
      const sessions = withProgressStore(harness.databasePath, listStreamSessions);
      const tag = sessions.find(session => session.stream === 2)?.tag;
      vi.stubEnv('RUN_MY_DAY_STREAM_TAG', tag);
      onTestFinished(() => {
        vi.unstubAllEnvs();
      });

      const result = await openStreamApp(harness, undefined);

      expect(result).toBe(
        'The app of #267 is open at https://mini.example.ts.net:4343/api/start-hand-test'
      );
    });
  });

  describe('when the stream holds no ticket', () => {
    it('says that it has no app', async () => {
      const harness = await startWithTickets(
        { 38: 'Scan folders', 267: 'Show tasks' },
        ON_MAC_MINI
      );

      const open = openStreamApp(harness, '3');

      await expect(open).rejects.toThrow('Stream 3 is free, so it has no app to open.');
    });
  });

  describe('when no stream has the number', () => {
    it('lists the streams to choose from', async () => {
      const harness = await startWithTickets(
        { 38: 'Scan folders', 267: 'Show tasks' },
        ON_MAC_MINI
      );

      const open = openStreamApp(harness, '9');

      await expect(open).rejects.toThrow('Name the stream of the app to open: 1, 2, 3, or 4.');
    });
  });
});
