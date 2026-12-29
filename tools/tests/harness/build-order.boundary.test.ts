import { writeFile } from 'node:fs/promises';

import { describe, expect, it } from 'vitest';

import { readBuildOrder } from '../../harness/build-order';
import { readGhToken } from '../../github/github-token';
import { NEVER, Pages, Refusal } from '../_fixtures/github/answers';
import { connectToFake, PROJECT_ITEMS_PATH } from '../_fixtures/github/connected-github';
import { answerGitHub, createHarness, findFakeGitHub } from '../_fixtures/harness/harness';
import { createFakeProgram } from '../_fixtures/secret-values/secret-value-check';

describe('reading the build order from GitHub', () => {
  describe('when GitHub lists the tickets on two pages', () => {
    it('reads each issue with its status, milestone and labels, in build order', async () => {
      const firstPage = [
        {
          id: 9267,
          node_id: 'node-267',
          content_type: 'Issue',
          content: {
            number: 267,
            user: { login: 'developer' },
            title: 'Show details',
            milestone: { title: '3. Alpha 0', state: 'open' },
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
          node_id: 'node-38',
          content_type: 'Issue',
          content: {
            number: 38,
            user: { login: 'developer' },
            title: 'Scan music',
            milestone: null,
            labels: [{ name: 'area: music' }],
          },
          fields: [{ id: 7, name: 'Status', value: { name: { raw: 'Todo' } } }],
        },
      ];
      const harness = await createHarness(new Pages(firstPage, secondPage));

      const buildOrder = await readBuildOrder(harness);

      expect(buildOrder).toEqual([
        {
          itemId: 9267,
          itemNodeId: 'node-267',
          number: 267,
          author: 'developer',
          title: 'Show details',
          isOpen: true,
          status: 'In Progress',
          milestone: '3. Alpha 0',
          isMilestoneOpen: true,
          labels: ['area: tasks list', 'bug'],
          openBlockers: 0,
        },
        {
          itemId: 9038,
          itemNodeId: 'node-38',
          number: 38,
          author: 'developer',
          title: 'Scan music',
          isOpen: true,
          status: 'Todo',
          milestone: null,
          isMilestoneOpen: false,
          labels: ['area: music'],
          openBlockers: 0,
        },
      ]);
    });
  });

  describe('when a ticket has no status', () => {
    it('reads the status as empty', async () => {
      const item = {
        id: 9038,
        node_id: 'node-38',
        content_type: 'Issue',
        content: {
          number: 38,
          user: { login: 'developer' },
          title: 'Scan music',
          milestone: null,
          labels: [],
        },
        fields: [{ id: 7, name: 'Status', value: null }],
      };
      const harness = await createHarness([item]);

      const buildOrder = await readBuildOrder(harness);

      expect(buildOrder).toEqual([
        {
          itemId: 9038,
          itemNodeId: 'node-38',
          number: 38,
          author: 'developer',
          title: 'Scan music',
          isOpen: true,
          status: '',
          milestone: null,
          isMilestoneOpen: false,
          labels: [],
          openBlockers: 0,
        },
      ]);
    });
  });

  describe('when the settings name a project and its status field', () => {
    it('asks for the open issues of that project, with that field', async () => {
      const created = await createHarness([]);
      const { settings } = created.github;
      const project = { owner: 'someone', number: 9, statusFieldId: 70 };
      const buildOrderProject = { ...settings.buildOrderProject, ...project };
      const fake = findFakeGitHub(created);
      const github = connectToFake(fake, { settings: { ...settings, buildOrderProject } });

      await readBuildOrder({ ...created, github });

      expect(fake.requests).toEqual([
        {
          method: 'GET',
          path: 'users/someone/projectsV2/9/items',
          query: { q: 'is:issue is:open', fields: '70', per_page: '100' },
          body: undefined,
        },
      ]);
    });
  });

  describe('when GitHub refuses the request', () => {
    it('gives the reason from GitHub', async () => {
      const harness = await createHarness(new Refusal(422, 'The field is unknown'));

      const reading = readBuildOrder(harness);

      await expect(reading).rejects.toThrow(
        'Cannot read the build order: GitHub refused the request: The field is unknown'
      );
    });
  });

  describe('when gh is not signed in', () => {
    it('says how to sign in, and works after the sign-in', async () => {
      const harness = await createHarness([]);
      const ghPath = await createFakeProgram('gh', '[ -f "$0-signed-in" ] || exit 1; echo token');
      const github = connectToFake(findFakeGitHub(harness), {
        readToken: () => readGhToken(ghPath),
      });

      const reading = readBuildOrder({ ...harness, github });

      await expect(reading).rejects.toThrow(
        'Cannot read the build order: gh is not signed in. Sign in with: gh auth login'
      );
      await writeFile(`${ghPath}-signed-in`, '');
      await expect(readBuildOrder({ ...harness, github })).resolves.toEqual([]);
    });
  });

  describe('when GitHub does not answer in time', () => {
    it('reports how long it waited', async () => {
      const harness = await createHarness([]);
      answerGitHub(harness, { [PROJECT_ITEMS_PATH]: NEVER });
      const github = connectToFake(findFakeGitHub(harness), { timeoutMilliseconds: 200 });

      const reading = readBuildOrder({ ...harness, github });

      await expect(reading).rejects.toThrow(
        'Cannot read the build order: GitHub did not answer within 0.2 seconds'
      );
    });
  });
});
