export const VISITOR = { user: { login: 'visitor' }, title: 'Visitor title', body: 'Visitor text' };

export function makeReview(id: number, login: string, body: string): object {
  return {
    id,
    user: { login },
    submitted_at: '2026-12-24T10:00:00Z',
    html_url: `review-url-${id}`,
    body,
    state: 'COMMENTED',
  };
}

export function makeThreadsAnswer(threads: { path: string; authors: string[] }[]): object {
  const nodes = threads.map(({ path, authors }) => ({
    id: path,
    isResolved: false,
    path,
    line: 4,
    comments: {
      nodes: authors.map((login, index) => ({
        databaseId: index + 1,
        author: { login },
        createdAt: '2026-12-24T10:00:00Z',
        url: `comment-url-${index + 1}`,
        body: `Text by ${login}`,
      })),
    },
  }));
  const reviewThreads = { pageInfo: { hasNextPage: false, endCursor: null }, nodes };
  return { data: { repository: { pullRequest: { reviewThreads } } } };
}

export function makeRun(id: number, sourceId: number | null): object {
  return {
    id,
    name: 'Pull request',
    head_branch: `branch-${id}`,
    conclusion: 'failure',
    status: 'completed',
    created_at: '2026-12-24T10:00:00Z',
    html_url: `run-url-${id}`,
    repository: { id: 1 },
    head_repository: sourceId === null ? null : { id: sourceId },
  };
}
