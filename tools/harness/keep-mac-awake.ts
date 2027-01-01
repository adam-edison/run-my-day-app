import type { Harness } from './harness.domain';
import { describeHarnessError } from './harness.error';
import { runOutsideProgram } from './outside-program';

export async function keepMacAwake(harness: Harness, whilePid: number): Promise<string[]> {
  try {
    await runOutsideProgram(harness.caffeinate, ['-i', '-w', String(whilePid)]);
    return [];
  } catch (error) {
    return [`This Mac can go to sleep. ${describeHarnessError(error)}`];
  }
}
