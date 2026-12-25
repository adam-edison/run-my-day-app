import {
  isBackgroundProgramRunning,
  startBackgroundProgram,
  stopBackgroundProgram,
} from '../background-programs';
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
    const reason = describeHarnessError(error);
    const localAddress = toLocalAddress(harness);
    return [`Hand tests: ${localAddress}, but the phone cannot open them. ${reason}`];
  }
}

export async function stopPage(harness: Harness): Promise<void> {
  await stopBackgroundProgram(harness, harness.page);
  const script = writeSharingEnd(harness, harness.page.httpsPort);
  await runOnComputer(harness, PAGE_COMPUTER, { script, isQuick: true });
}

export async function restartPage(harness: Harness): Promise<string[]> {
  if (await isBackgroundProgramRunning(harness, harness.page)) {
    return [];
  }

  await startBackgroundProgram(harness, harness.page);
  return ['The hand test page was started again'];
}

export async function listPageLines(harness: Harness): Promise<string[]> {
  const isRunning = await isBackgroundProgramRunning(harness, harness.page);
  return isRunning ? [`Hand tests: ${await readPageAddress(harness)}`] : [];
}

export async function readPageAddress(harness: Harness): Promise<string> {
  try {
    const host = await readTailscaleHost(harness, PAGE_COMPUTER);
    return `https://${host}:${harness.page.httpsPort}`;
  } catch (error) {
    describeHarnessError(error);
    return toLocalAddress(harness);
  }
}

function toLocalAddress({ page }: Harness): string {
  return `http://localhost:${page.port}`;
}
