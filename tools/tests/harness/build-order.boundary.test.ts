import { describe, expect, it } from 'vitest';

import { readBuildOrder } from '../../harness/build-order';
import { createHarness, printJson } from '../_fixtures/harness/harness';

describe('reading the build order from GitHub', () => {
  describe('when GitHub lists the tickets on two pages', () => {
    it('reads each issue with its status, milestone and labels, in build order', async () => {
      const firstPage = [
        {
          id: 9267,
          content_type: 'Issue',
          content: {
            number: 267,
            title: 'Show details',
            milestone: { title: '3. Alpha 0' },
            labels: [{ name: 'area: tasks list' }, { name: 'bug' }],
          },
          fields: [
            { id: 6, name: 'Size', value: { name: { raw: 'Large' } } },
            { id: 7, name: 'Status', value: { name: { raw: 'In Progress' } } },
          ],
        },
        {
          id: 9900,
          content_type: 'PullRequest',
          content: { number: 900, title: 'A pull request', milestone: null, labels: [] },
          fields: [{ id: 7, name: 'Status', value: { name: { raw: 'Todo' } } }],
        },
      ];
      const secondPage = [
        {
          id: 9038,
          content_type: 'Issue',
          content: {
            number: 38,
            title: 'Scan music',
            milestone: null,
            labels: [{ name: 'area: music' }],
          },
          fields: [{ id: 7, name: 'Status', value: { name: { raw: 'Todo' } } }],
        },
      ];
      const harness = await createHarness(printJson([firstPage, secondPage]));

      const buildOrder = await readBuildOrder(harness);

      expect(buildOrder).toEqual([
        {
          itemId: 9267,
          number: 267,
          title: 'Show details',
          status: 'In Progress',
          milestone: '3. Alpha 0',
          labels: ['area: tasks list', 'bug'],
        },
        {
          itemId: 9038,
          number: 38,
          title: 'Scan music',
          status: 'Todo',
          milestone: null,
          labels: ['area: music'],
        },
      ]);
    });
  });

  describe('when a ticket has no status', () => {
    it('reads the status as empty', async () => {
      const item = {
        id: 9038,
        content_type: 'Issue',
        content: { number: 38, title: 'Scan music', milestone: null, labels: [] },
        fields: [{ id: 7, name: 'Status', value: null }],
      };
      const harness = await createHarness(printJson([[item]]));

      const buildOrder = await readBuildOrder(harness);

      expect(buildOrder).toEqual([
        {
          itemId: 9038,
          number: 38,
          title: 'Scan music',
          status: '',
          milestone: null,
          labels: [],
        },
      ]);
    });
  });

  describe('when the settings name a project and its status field', () => {
    it('asks the REST API for the open issues of that project, with that field', async () => {
      const query = 'q=is%3Aissue+is%3Aopen&fields=70&per_page=100';
      const endpoint = `users/someone/projectsV2/9/items?${query}`;
      const answer =
        `if [ "$*" = 'api ${endpoint} --paginate --slurp' ]; ` +
        `then printf '[[]]'; else exit 1; fi`;
      const created = await createHarness(answer);
      const { settings } = created;
      const project = { owner: 'someone', number: 9, statusFieldId: 70 };
      const buildOrderProject = { ...settings.buildOrderProject, ...project };
      const harness = { ...created, settings: { ...settings, buildOrderProject } };

      const buildOrder = await readBuildOrder(harness);

      expect(buildOrder).toEqual([]);
    });
  });

  describe('when GitHub refuses the request', () => {
    it('gives the reason from GitHub', async () => {
      const harness = await createHarness(`echo 'gh: API rate limit exceeded' >&2; exit 1`);

      const reading = readBuildOrder(harness);

      await expect(reading).rejects.toThrow(
        'Cannot read the build order: gh failed: gh: API rate limit exceeded'
      );
    });
  });

  describe('when gh is not signed in', () => {
    it('says how to sign in', async () => {
      const harness = await createHarness(`echo 'Alternatively, set GH_TOKEN.' >&2; exit 4`);

      const reading = readBuildOrder(harness);

      await expect(reading).rejects.toThrow(
        'Cannot read the build order: gh is not signed in. Sign in with: gh auth login'
      );
    });
  });

  describe('when gh does not answer in time', () => {
    it('reports how long it waited', async () => {
      const harness = await createHarness('sleep 5');
      const gh = { ...harness.gh, timeoutMilliseconds: 200 };

      const reading = readBuildOrder({ ...harness, gh });

      await expect(reading).rejects.toThrow(
        'Cannot read the build order: gh did not answer within 0.2 seconds'
      );
    });
  });

  describe('when gh prints something that is not JSON', () => {
    it('reports that the answer cannot be read', async () => {
      const harness = await createHarness(`printf 'not json'`);

      const reading = readBuildOrder(harness);

      await expect(reading).rejects.toThrow(
        'Cannot read the build order: Cannot read the answer from GitHub'
      );
    });
  });
});
