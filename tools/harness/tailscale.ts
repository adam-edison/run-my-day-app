import { runOnComputer } from './computer-shell';
import type { Harness } from './harness.domain';
import { HarnessError } from './harness.error';
import { quoteForShell } from './shell-text.domain';
import { COMPUTER_NAMES, type Computer } from './stream-place.domain';

export async function readTailscaleHost(harness: Harness, computer: Computer): Promise<string> {
  const script = `${writeTailscalePath(harness)} status --json`;
  const output = await runOnComputer(harness, computer, { script, isQuick: true });
  const status = JSON.parse(output) as { Self?: { DNSName?: string } };
  const host = status.Self?.DNSName?.replace(/\.$/, '');

  if (host === undefined || host === '') {
    const name = COMPUTER_NAMES[computer];
    throw new HarnessError(`Tailscale on the ${name} gives no address. See docs/mac-mini.md.`);
  }

  return host;
}

export function writeSharing(
  harness: Harness,
  { port, httpsPort }: { port: number; httpsPort: number }
): string {
  const tailscale = writeTailscalePath(harness);
  return `${tailscale} serve --bg --https=${httpsPort} ${port} >/dev/null`;
}

export function writeSharingEnd(harness: Harness, httpsPort: number | string): string {
  const tailscale = writeTailscalePath(harness);
  return `${tailscale} serve --https=${httpsPort} off >/dev/null 2>&1 || true`;
}

function writeTailscalePath(harness: Harness): string {
  return quoteForShell(harness.containers.tailscalePath);
}
