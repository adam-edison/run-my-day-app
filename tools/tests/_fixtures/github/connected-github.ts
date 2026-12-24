import { connectToGitHub, type GitHub, type GitHubAccess } from '../../../github/github-client';
import type { GitHubSettings } from '../../../github/github.domain';
import { startFakeGitHub, type FakeGitHub, type SentRequest } from './fake-github';

export const PROJECT_ITEMS_PATH = 'users/project-owner/projectsV2/4/items';
const ANSWER_LIMIT_MILLISECONDS = 4000;
const PAUSE_MILLISECONDS = 10;

export const TEST_SETTINGS: GitHubSettings = {
  developerAccount: 'developer',
  repository: { owner: 'o', repo: 'r' },
  buildOrderProject: {
    owner: 'project-owner',
    number: 4,
    nodeId: 'project-node',
    statusFieldId: 7,
    statusOptionIds: {
      Todo: 'todo-option',
      'In Progress': 'in-progress-option',
      Done: 'done-option',
    },
  },
};

export function connectToFake({ url }: FakeGitHub, changes: Partial<GitHubAccess> = {}): GitHub {
  return connectToGitHub({
    settings: TEST_SETTINGS,
    apiUrl: url,
    timeoutMilliseconds: ANSWER_LIMIT_MILLISECONDS,
    longestWaitSeconds: 0,
    pauseMilliseconds: PAUSE_MILLISECONDS,
    readToken: () => Promise.resolve('test-token'),
    ...changes,
  });
}

export async function connectWithAnswers(
  answers: Record<string, unknown>,
  changes: Partial<GitHubAccess> = {}
): Promise<{ github: GitHub; fake: FakeGitHub }> {
  const fake = await startFakeGitHub();
  fake.answers = answers;
  return { github: connectToFake(fake, changes), fake };
}

export function listChanges({ requests }: FakeGitHub): Omit<SentRequest, 'query'>[] {
  const changes = requests.filter(({ method }) => method !== 'GET');
  return changes.map(({ method, path, body }) => ({ method, path, body }));
}
