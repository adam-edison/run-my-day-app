import { spawn } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';

import { describe, expect, it, onTestFinished } from 'vitest';

import { keepMacAwake } from '../../harness/keep-mac-awake';
import { runOutsideProgram } from '../../harness/outside-program';
import { createHarness } from '../_fixtures/harness/harness';
import { makeBuildOrder } from '../_fixtures/harness/project-items';

describe('keeping the Mac awake', () => {
  describe.skipIf(process.platform !== 'darwin')('when a program runs', () => {
    it('prevents idle sleep until the program ends', async () => {
      const harness = await createHarness(makeBuildOrder({}));
      const program = spawn('sleep', ['60']);
      onTestFinished(() => void program.kill());
      const pmset = { path: 'pmset', timeoutMilliseconds: 4000 };
      const reason = `caffeinate asserting on behalf of Process ID ${program.pid}`;

      const awake = keepMacAwake(harness, program.pid ?? 0);
      await wait(500);
      const whileRunning = await runOutsideProgram(pmset, ['-g', 'assertions']);
      program.kill();
      const problems = await awake;
      const afterEnd = await runOutsideProgram(pmset, ['-g', 'assertions']);

      expect(whileRunning).toContain(reason);
      expect(afterEnd).not.toContain(reason);
      expect(problems).toEqual([]);
    });
  });

  describe('when caffeinate is missing', () => {
    it('says that the Mac can go to sleep', async () => {
      const created = await createHarness(makeBuildOrder({}));
      const caffeinate = { path: '/missing/caffeinate', timeoutMilliseconds: 0 };

      const problems = await keepMacAwake({ ...created, caffeinate }, process.pid);

      expect(problems).toEqual([
        'This Mac can go to sleep. caffeinate is not installed, or is not on the PATH',
      ]);
    });
  });
});
