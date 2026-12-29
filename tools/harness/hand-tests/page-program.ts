import { isBackgroundProgramRunning, startBackgroundProgram } from '../background-programs';
import { runOnComputer } from '../computer-shell';
import type { Harness } from '../harness.domain';
import { describeHarnessError } from '../harness.error';
import { readTailscaleHost, writeSharing, writeSharingEnd } from '../tailscale';

const PAGE_COMPUTER = 'macBookPro';

export async function startPage(harness: Harness): Promise<string[]> {
  await startBackgroundProgram(harness, harness.page);

  try {
    const script = writeSharing(harness, harness.page);
    await runOnComputer(harness, PAGE_COMPUTER, { script, isQuick: true });
    return [`Hand tests: ${await readPageAddress(harness)}`];
  } catch (error) {
    return [describeClosedPage(error)];
  }
}

export async function endPageSharing(harness: Harness): Promise<void> {
  const script = writeSharingEnd(harness, harness.page.httpsPort);
  await runOnComputer(harness, PAGE_COMPUTER, { script, isQuick: true });
}

export async function restartPage(harness: Harness): Promise<string[]> {
  if (await isBackgroundProgramRunning(harness, harness.page)) {
    return [];
  }

  await startBackgroundProgram(harness, harness.page, 'keepLog');
  return ['The hand test page was started again'];
}

export async function listPageLines(harness: Harness): Promise<string[]> {
  if (!(await isBackgroundProgramRunning(harness, harness.page))) {
    return [];
  }

  try {
    return [`Hand tests: ${await readPageAddress(harness)}`];
  } catch (error) {
    return [describeClosedPage(error)];
  }
}

export async function readPageAddress(harness: Harness): Promise<string> {
  const host = await readTailscaleHost(harness, PAGE_COMPUTER);
  return `https://${host}:${harness.page.httpsPort}`;
}

function describeClosedPage(error: unknown): string {
  return `Hand tests: no device can open them. ${describeHarnessError(error)}`;
}
