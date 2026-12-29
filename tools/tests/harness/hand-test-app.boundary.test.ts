import { describe, expect, it } from 'vitest';

import { forgetOpenApps, updateHandTest } from '../../harness/hand-tests/app-updates';
import { checkStreams } from '../../harness/stream-check';
import { changeComputers, listContainerCalls, listParts } from '../_fixtures/harness/containers';
import { readLastMessage } from '../_fixtures/harness/github';
import {
  publishText,
  readApp,
  startWithTicketBranch,
  TWO_CASES,
} from '../_fixtures/harness/hand-tests';

const TIMEOUT_MILLISECONDS = 15_000;

describe('the app of a hand test', { timeout: TIMEOUT_MILLISECONDS }, () => {
  it('opens for a waiting test, stays open, and opens again after a restart', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const stateBefore = readApp(harness).state;

    await updateHandTest(harness, 38);
    const appAfterOpening = readApp(harness);
    await updateHandTest(harness, 38);
    const firstCalls = await listContainerCalls(harness);
    forgetOpenApps(harness);
    await changeComputers(harness, { 'macBookPro/app-fails': '' });
    await updateHandTest(harness, 38);

    const allCalls = await listContainerCalls(harness);
    const appStart = / docker start .*-app/;
    expect(stateBefore).toBe('starting');
    expect(appAfterOpening).toMatchObject({
      state: 'ready',
      address: 'https://mini.example.ts.net:4243/api/start-hand-test',
    });
    expect(firstCalls.filter(call => appStart.test(call))).toHaveLength(1);
    expect(allCalls.filter(call => appStart.test(call))).toHaveLength(2);
    expect(readApp(harness).state).toBe('ready');
  });

  it('opens again when the open copy is not shared through Tailscale', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    await updateHandTest(harness, 38);
    const containers = await listParts(harness, 'macBookPro', 'container');
    const app = containers.find(name => name.endsWith('-app')) ?? '';
    await changeComputers(harness, { [`macBookPro/container/${app}/labels`]: '' });

    await updateHandTest(harness, 38);

    const calls = await listContainerCalls(harness);
    expect(calls.filter(call => / docker start .*-app/.test(call))).toHaveLength(2);
  });

  it('does not open for a test that needs no app', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES, { needsApp: false });

    await updateHandTest(harness, 38);

    const calls = await listContainerCalls(harness);
    expect(calls.filter(call => call.includes('docker create'))).toEqual([]);
    expect(readApp(harness).state).toBe('ready');
  });

  it('tells the page and the stream once when it does not start', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    await changeComputers(harness, { 'app-does-not-answer': '', 'macBookPro/app-fails': '' });

    await updateHandTest(harness, 38);
    await updateHandTest(harness, 38);

    const lines = await checkStreams(harness);
    const message = await readLastMessage(harness);
    expect(readApp(harness).state).toBe('failed');
    expect(lines).toContain('Stream 1: woken with a hand test message');
    expect(message?.match(/The app copy did not start/g)).toHaveLength(1);
    expect(message).toContain('The web build failed');
  });
});
