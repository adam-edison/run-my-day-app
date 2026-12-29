import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { startHarness } from '../../harness/start-harness';
import { stopHarness } from '../../harness/stop-harness';
import { checkStreamsForLog } from '../../harness/stream-check-log';
import { listStreams } from '../../harness/stream-status';
import { listContainerCalls } from '../_fixtures/harness/containers';
import { createHarness, runWithPageListed } from '../_fixtures/harness/harness';
import { makeBuildOrder } from '../_fixtures/harness/project-items';
import { createFakeProgram } from '../_fixtures/secret-values/secret-value-check';

const ADDRESS = 'Hand tests: https://mini.example.ts.net:4142';

describe('the hand test page program', () => {
  it('starts with the harness, and is shared with the phone', async () => {
    const harness = await createHarness(makeBuildOrder({}));
    const startsPath = join(dirname(harness.repositoryFolder), 'starts.log');
    const path = await createFakeProgram('page', `echo "$1" >> '${startsPath}'`);

    const result = await startHarness({ ...harness, page: { ...harness.page, path } });

    await expect
      .poll(() => readFile(startsPath, 'utf8').catch(() => ''))
      .toBe(`${harness.page.scriptPath}\n`);
    expect(result).toContain(ADDRESS);
    expect(await listContainerCalls(harness)).toContain('tailscale serve --bg --https=4142 0 ');
  });

  it('does not start a second time while it runs, and the status shows its address', async () => {
    const harness = await runWithPageListed(await createHarness(makeBuildOrder({})));

    const log = await checkStreamsForLog(harness);

    expect(log).not.toContain('The hand test page was started again');
    expect(await listStreams(harness)).toContain(ADDRESS);
  });

  it('gives the reason instead of an address when Tailscale does not answer', async () => {
    const created = await createHarness(makeBuildOrder({}));
    const tailscalePath = await createFakeProgram('tailscale', 'echo "is stopped" >&2; exit 1');
    const containers = { ...created.containers, tailscalePath };
    const harness = await runWithPageListed({ ...created, containers });

    const status = await listStreams(harness);

    expect(status).toContain('Hand tests: no device can open them. ');
    expect(status).toContain('is stopped');
    expect(status).not.toContain('localhost');
  });

  it('is started again by the check when it has ended', async () => {
    const harness = await createHarness(makeBuildOrder({}));
    await startHarness(harness);

    const log = await checkStreamsForLog(harness);

    expect(log).toContain(' The hand test page was started again\n');
  });

  it('is no longer shared after the harness stops', async () => {
    const harness = await createHarness(makeBuildOrder({}));
    await startHarness(harness);

    await stopHarness(harness);

    expect(await listContainerCalls(harness)).toContain('tailscale serve --https=4142 off ');
  });
});
