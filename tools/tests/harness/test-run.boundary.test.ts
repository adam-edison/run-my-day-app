import { EventEmitter, once } from 'node:events';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

import { describe, expect, it } from 'vitest';

import { withHeavyTurn } from '../../harness/heavy-turns';
import {
  changeComputers,
  listContainerCalls,
  listParts,
  runTests,
} from '../_fixtures/harness/containers';
import { startWithTickets } from '../_fixtures/harness/started-harness';
import { createFakeProgram } from '../_fixtures/secret-values/secret-value-check';

const BOUNDARY_TEST = ['test:boundary', 'apps/server/tests/a.boundary.test.ts'];
const BROWSER_TEST = ['test:e2e', 'e2e/tasks.e2e.test.ts'];
const ON_MAC_MINI = { macMini: 4, macBookPro: 0 };
const TIMEOUT_MILLISECONDS = 15_000;

describe('running the tests of a stream on the Mac mini', { timeout: TIMEOUT_MILLISECONDS }, () => {
  describe('when the clone has a changed, a new, a deleted, and an ignored file', () => {
    it('runs with the first two, and without the last two', async () => {
      const harness = await startWithTickets({ 38: 'Scan folders' }, ON_MAC_MINI);
      const folder = `${harness.cloneFolderPrefix}1`;
      await writeFile(join(folder, 'README.md'), 'Changed text\n');
      await writeFile(join(folder, 'new file.txt'), 'New text\n');
      await writeFile(join(folder, '.gitignore'), 'private.txt\n');
      await writeFile(join(folder, 'private.txt'), 'Private text\n');
      await rm(join(folder, 'deleted.txt'));
      await changeComputers(harness, { 'container-npm': 'ls -A; cat README.md "new file.txt"' });

      const { exitCode, output } = await runTests(harness, {
        stream: 1,
        folder,
        testArgs: BOUNDARY_TEST,
      });

      expect(exitCode).toBe(0);
      expect(output).toContain('Changed text\nNew text\n');
      expect(output).not.toContain('private.txt');
      expect(output).not.toContain('deleted.txt');
    });
  });

  describe('when the tests pass', () => {
    it('shows their output, ends with 0, and removes the container', async () => {
      const harness = await startWithTickets({ 38: 'Scan folders' }, ON_MAC_MINI);
      const folder = `${harness.cloneFolderPrefix}1`;
      await changeComputers(harness, { 'container-npm': 'echo "Ran: $*"' });

      const result = await runTests(harness, { stream: 1, folder, testArgs: BOUNDARY_TEST });

      expect(result).toEqual({
        exitCode: 0,
        output: 'Ran: run test:boundary -- apps/server/tests/a.boundary.test.ts\n',
      });
      expect(await listParts(harness, 'macMini', 'container')).toEqual([]);
    });
  });

  describe('when Docker has 6 processor cores', () => {
    it('gives the run 3 test workers, so that two runs fit at once', async () => {
      const harness = await startWithTickets({ 38: 'Scan folders' }, ON_MAC_MINI);
      const folder = `${harness.cloneFolderPrefix}1`;
      await changeComputers(harness, { 'container-npm': 'echo "Workers: $VITEST_MAX_WORKERS"' });

      const { output } = await runTests(harness, { stream: 1, folder, testArgs: BOUNDARY_TEST });

      expect(output).toBe('Workers: 3\n');
    });
  });

  describe('when a test fails', () => {
    it('shows the output, and ends with the exit code of the tests', async () => {
      const harness = await startWithTickets({ 38: 'Scan folders' }, ON_MAC_MINI);
      const folder = `${harness.cloneFolderPrefix}1`;
      await changeComputers(harness, { 'container-npm': 'echo "1 failed" >&2; exit 7' });

      const result = await runTests(harness, { stream: 1, folder, testArgs: BOUNDARY_TEST });

      expect(result).toEqual({ exitCode: 7, output: '1 failed\n' });
    });
  });

  describe('when the connection is lost during the tests', () => {
    it('names the Mac mini, and says that no test failed', async () => {
      const harness = await startWithTickets({ 38: 'Scan folders' }, ON_MAC_MINI);
      const folder = `${harness.cloneFolderPrefix}1`;
      await changeComputers(harness, { 'macMini/connection-drops': '' });

      const { exitCode, output } = await runTests(harness, {
        stream: 1,
        folder,
        testArgs: BOUNDARY_TEST,
      });

      expect(exitCode).toBe(1);
      expect(output).toContain(
        'The tests did not finish on the Mac mini. This is not a failed test. ' +
          'The connection to the running tests was lost'
      );
    });
  });

  describe('when a browser test takes a screenshot', () => {
    it('brings it back to the clone, in place of the results of an older run', async () => {
      const harness = await startWithTickets({ 38: 'Scan folders' }, ON_MAC_MINI);
      const folder = `${harness.cloneFolderPrefix}1`;
      await writeFile(join(folder, '.gitignore'), 'test-results/\n');
      await mkdir(join(folder, 'test-results'));
      await writeFile(join(folder, 'test-results/old.png'), 'Old');
      const takeScreenshot =
        'mkdir -p test-results/tasks/pr-screenshots; ' +
        'printf New > test-results/tasks/pr-screenshots/01-task-list.png';
      await changeComputers(harness, { 'container-npm': takeScreenshot });

      await runTests(harness, { stream: 1, folder, testArgs: BROWSER_TEST });

      const screenshotPath = join(folder, 'test-results/tasks/pr-screenshots/01-task-list.png');
      const oldPath = join(folder, 'test-results/old.png');
      expect(await readFile(screenshotPath, 'utf8')).toBe('New');
      await expect(readFile(oldPath)).rejects.toThrow('ENOENT');
    });
  });

  describe('when the run is cut off', () => {
    it('leaves no container', async () => {
      const harness = await startWithTickets({ 38: 'Scan folders' }, ON_MAC_MINI);
      const folder = `${harness.cloneFolderPrefix}1`;
      await changeComputers(harness, { 'container-npm': 'echo started; sleep 3' });

      const { exitCode } = await runTests(harness, {
        stream: 1,
        folder,
        testArgs: BOUNDARY_TEST,
        stopAfterStart: true,
      });

      expect(exitCode).toBe(1);
      expect(await listParts(harness, 'macMini', 'container')).toEqual([]);
    });
  });

  describe('when two other heavy runs already use the Mac mini', () => {
    it('says that it waits, and then runs', async () => {
      const harness = await startWithTickets({ 38: 'Scan folders' }, ON_MAC_MINI);
      const folder = `${harness.cloneFolderPrefix}1`;
      const firstRun = withHeavyTurn(harness, 'macMini', () => wait(3000));
      const secondRun = withHeavyTurn(harness, 'macMini', () => wait(3000));

      const { exitCode, output } = await runTests(harness, {
        stream: 1,
        folder,
        testArgs: BOUNDARY_TEST,
      });

      await Promise.all([firstRun, secondRun]);
      expect(exitCode).toBe(0);
      expect(output).toBe(
        'Two other test runs or web builds use the Mac mini, so this one waits for its turn.\n' +
          'Tests passed\n'
      );
    });
  });

  describe('when two heavy runs use the MacBook Pro', () => {
    it('runs on the Mac mini without waiting', async () => {
      const harness = await startWithTickets({ 38: 'Scan folders' }, ON_MAC_MINI);
      const folder = `${harness.cloneFolderPrefix}1`;
      const otherRuns = new EventEmitter();
      const firstRun = withHeavyTurn(harness, 'macBookPro', () => once(otherRuns, 'end'));
      const secondRun = withHeavyTurn(harness, 'macBookPro', () => once(otherRuns, 'end'));

      const { output } = await runTests(harness, { stream: 1, folder, testArgs: BOUNDARY_TEST });

      otherRuns.emit('end');
      await Promise.all([firstRun, secondRun]);
      expect(output).toBe('Tests passed\n');
    });
  });

  describe('when two streams have the same lock file, and a third has another', () => {
    it('shares one package volume between the first two', async () => {
      const tickets = { 38: 'Scan folders', 267: 'Show tasks', 399: 'Keep a run' };
      const harness = await startWithTickets(tickets, ON_MAC_MINI);
      const lock = { packages: { 'node_modules/@playwright/test': { version: '9.9.9' } } };
      await writeFile(`${harness.cloneFolderPrefix}3/package-lock.json`, JSON.stringify(lock));

      const volumeCounts: number[] = [];
      for (const stream of [1, 2, 3]) {
        const folder = `${harness.cloneFolderPrefix}${stream}`;
        await runTests(harness, { stream, folder, testArgs: BOUNDARY_TEST });
        const volumes = await listParts(harness, 'macMini', 'volume');
        volumeCounts.push(volumes.length);
      }

      expect(volumeCounts).toEqual([1, 1, 2]);
    });
  });

  describe('when the run names a boundary test in tools', () => {
    it('runs it on the MacBook Pro, in the clone', async () => {
      const harness = await startWithTickets({ 38: 'Scan folders' }, ON_MAC_MINI);
      const folder = `${harness.cloneFolderPrefix}1`;
      const npmPath = await createFakeProgram('npm', 'echo "Here: $*"; pwd; exit 3');
      const localHarness = { ...harness, npm: { path: npmPath, timeoutMilliseconds: 4000 } };
      const callsBefore = await listContainerCalls(harness);

      const { exitCode, output } = await runTests(localHarness, {
        stream: 1,
        folder,
        testArgs: ['test:boundary', 'tools/tests/a.boundary.test.ts'],
      });

      expect(exitCode).toBe(3);
      expect(output).toContain('Here: run test:boundary -- tools/tests/a.boundary.test.ts\n');
      expect(output).toContain('stream-1\n');
      expect(await listContainerCalls(harness)).toEqual(callsBefore);
    });
  });
});
