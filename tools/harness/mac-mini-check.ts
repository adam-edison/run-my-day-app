import { runOnComputer, type ComputerWork } from './computer-shell';
import { writeSettingsCheck } from './development-settings.domain';
import type { Harness } from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';
import { readSharedParts, writePartsScript } from './shared-parts';

const GUIDE = 'See docs/mac-mini.md.';
const NEEDED_GIGABYTES = 10;
const KILOBYTES_PER_GIGABYTE = 1024 * 1024;
const READ_FREE_KILOBYTES = `df -Pk "$HOME" | awk 'NR == 2 { print $4 }'`;

export async function checkMacMini(harness: Harness): Promise<string[]> {
  await runOnComputer(harness, 'macMini', { script: 'true', isQuick: true });
  const dockerCheck = { script: 'docker version >/dev/null', isQuick: true };
  await runCheck(harness, dockerCheck, 'Docker does not run on the Mac mini.');

  const parts = readSharedParts(harness, harness.repositoryFolder);
  const partsWork = { script: writePartsScript(harness, parts) };
  await runCheck(harness, partsWork, 'The Mac mini cannot build the Docker image for the tests.');

  const settingsCheck = { script: writeSettingsCheck(parts.image), isQuick: true };
  const settingsProblem = 'The Mac mini cannot read the development settings from Doppler.';
  await runCheck(harness, settingsCheck, settingsProblem);
  return readDiskWarnings(harness);
}

async function runCheck(harness: Harness, work: ComputerWork, problem: string): Promise<void> {
  try {
    await runOnComputer(harness, 'macMini', work);
  } catch (error) {
    throw new HarnessError(`${problem} ${describeHarnessError(error)}. ${GUIDE}`);
  }
}

async function readDiskWarnings(harness: Harness): Promise<string[]> {
  const output = await runOnComputer(harness, 'macMini', {
    script: READ_FREE_KILOBYTES,
    isQuick: true,
  });
  const freeGigabytes = Number(output) / KILOBYTES_PER_GIGABYTE;
  return freeGigabytes < NEEDED_GIGABYTES
    ? [`Warning: the Mac mini has only ${freeGigabytes.toFixed(1)} GB of free disk space.`]
    : [];
}
