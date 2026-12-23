import { runOnComputer } from './computer-shell';
import { writeSettingsCheck } from './development-settings.domain';
import type { Harness } from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';
import { readSharedParts, writePartsScript } from './shared-parts';

const GUIDE = 'See docs/mac-mini.md.';
const NEEDED_GIGABYTES = 10;
const KILOBYTES_PER_GIGABYTE = 1024 * 1024;
const QUICK_TIMEOUT_MILLISECONDS = 30_000;
const READ_FREE_KILOBYTES = `df -Pk "$HOME" | awk 'NR == 2 { print $4 }'`;

export async function checkMacMini(harness: Harness): Promise<string[]> {
  const shell = { ...harness.shell, timeoutMilliseconds: QUICK_TIMEOUT_MILLISECONDS };
  const quickHarness = { ...harness, shell };
  await runOnComputer(quickHarness, 'macMini', { script: 'true' });
  await runCheck(quickHarness, 'docker version >/dev/null', 'Docker does not run on the Mac mini.');

  const parts = readSharedParts(harness, harness.repositoryFolder);
  const partsScript = writePartsScript(harness, parts);
  await runCheck(harness, partsScript, 'The Mac mini cannot build the Docker image for the tests.');

  const settingsCheck = writeSettingsCheck('macMini', parts.image);
  const settingsProblem = 'The Mac mini cannot read the development settings from Doppler.';
  await runCheck(quickHarness, settingsCheck, settingsProblem);
  return readDiskWarnings(quickHarness);
}

async function runCheck(harness: Harness, script: string, problem: string): Promise<void> {
  try {
    await runOnComputer(harness, 'macMini', { script });
  } catch (error) {
    throw new HarnessError(`${problem} ${describeHarnessError(error)}. ${GUIDE}`);
  }
}

async function readDiskWarnings(harness: Harness): Promise<string[]> {
  const output = await runOnComputer(harness, 'macMini', { script: READ_FREE_KILOBYTES });
  const freeGigabytes = Number(output) / KILOBYTES_PER_GIGABYTE;
  return freeGigabytes < NEEDED_GIGABYTES
    ? [`Warning: the Mac mini has only ${freeGigabytes.toFixed(1)} GB of free disk space.`]
    : [];
}
