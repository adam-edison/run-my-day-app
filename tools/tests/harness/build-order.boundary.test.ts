import { describe, expect, it } from 'vitest';

import { readBuildOrder } from '../../harness/build-order';
import { createHarness, printJson } from '../_fixtures/harness/harness';

describe('reading the build order with gh', () => {
  describe('when gh lists open issues and other items', () => {
    it('reads each issue with its status, milestone and labels, in build order', async () => {
      const output = {
        items: [
          {
            content: { number: 267, title: 'Show details', type: 'Issue' },
            status: 'In Progress',
            milestone: { title: '3. Alpha 0' },
            labels: ['area: tasks list', 'bug'],
          },
          {
            content: { number: 900, title: 'A pull request', type: 'PullRequest' },
            status: 'Todo',
            milestone: { title: '3. Alpha 0' },
            labels: [],
          },
          {
            content: { number: 38, title: 'Scan music', type: 'Issue' },
            status: 'Todo',
            labels: ['area: music'],
          },
        ],
      };
      const harness = await createHarness(printJson(output));

      const buildOrder = await readBuildOrder(harness);

      expect(buildOrder).toEqual([
        {
          number: 267,
          title: 'Show details',
          status: 'In Progress',
          milestone: '3. Alpha 0',
          labels: ['area: tasks list', 'bug'],
        },
        {
          number: 38,
          title: 'Scan music',
          status: 'Todo',
          milestone: null,
          labels: ['area: music'],
        },
      ]);
    });
  });

  describe('when gh is asked for the build order', () => {
    it('asks for open issues only', async () => {
      const answer =
        `case "$*" in *"--query is:issue is:open"*) printf '{"items":[]}';; ` + `*) exit 1;; esac`;
      const harness = await createHarness(answer);

      const buildOrder = await readBuildOrder(harness);

      expect(buildOrder).toEqual([]);
    });

    it('asks for the project that the settings name', async () => {
      const answer =
        `case "$*" in *"item-list 9 --owner some-team "*) printf '{"items":[]}';; ` +
        `*) exit 1;; esac`;
      const created = await createHarness(answer);
      const buildOrderProject = { owner: 'some-team', number: 9 };
      const harness = { ...created, settings: { ...created.settings, buildOrderProject } };

      const buildOrder = await readBuildOrder(harness);

      expect(buildOrder).toEqual([]);
    });
  });

  describe('when gh fails', () => {
    it('reports that the build order cannot be read, and how to check the sign-in', async () => {
      const harness = await createHarness('exit 1');

      const reading = readBuildOrder(harness);

      await expect(reading).rejects.toThrow(
        'Cannot read the build order with gh: the command failed. ' +
          'Check the sign-in with: gh auth status'
      );
    });
  });

  describe('when gh does not answer in time', () => {
    it('reports how long it waited', async () => {
      const harness = await createHarness('sleep 5');
      const gh = { ...harness.gh, timeoutMilliseconds: 200 };

      const reading = readBuildOrder({ ...harness, gh });

      await expect(reading).rejects.toThrow(
        'Cannot read the build order with gh: the command did not answer within 0.2 seconds'
      );
    });
  });

  describe('when gh prints something that is not the expected JSON', () => {
    it('reports that the build order cannot be read', async () => {
      const harness = await createHarness(`printf 'not json'`);

      const reading = readBuildOrder(harness);

      await expect(reading).rejects.toThrow(
        'Cannot read the build order with gh: the output is not the expected JSON'
      );
    });
  });
});
