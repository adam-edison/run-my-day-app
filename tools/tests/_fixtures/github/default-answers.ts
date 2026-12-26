import { makeIssue, makePull } from './answers';
import type { SentRequest } from './fake-github';

const NEW_POST_URL = 'https://github.com/o/r/new-reply';

const DEFAULT_ANSWERS: [RegExp, (number: number) => unknown][] = [
  [/^$/, () => ({ default_branch: 'main' })],
  [/^issues\/(\d+)$/, number => makeIssue(number)],
  [/^pulls\/(\d+)$/, number => makePull(number)],
  [/^compare\//, () => ({ commits: [] })],
  [/\/check-runs$/, () => ({ total_count: 0, check_runs: [] })],
  [/\/workflows\/[^/]+\/runs$/, () => ({ total_count: 0, workflow_runs: [] })],
  [/\/status$/, () => ({ statuses: [] })],
];

export function chooseDefaultAnswer({ method, path, body }: SentRequest): unknown {
  if (path === 'graphql') {
    return { data: {} };
  }

  if (method !== 'GET') {
    return chooseChangeAnswer(path, body as object | undefined);
  }

  for (const [pattern, answer] of DEFAULT_ANSWERS) {
    const match = pattern.exec(path);

    if (match !== null) {
      return answer(Number(match[1]));
    }
  }

  return [];
}

function chooseChangeAnswer(path: string, body: object | undefined): unknown {
  const [, kind, number] = /^(issues|pulls)\/(\d+)$/.exec(path) ?? [];

  if (kind === undefined) {
    return { id: 1, user: { login: 'developer' }, ...body, html_url: NEW_POST_URL };
  }

  const make = kind === 'issues' ? makeIssue : makePull;
  const { title, state } = (body ?? {}) as { title?: string; state?: string };
  return make(Number(number), {
    ...(title === undefined ? {} : { title }),
    ...(state === undefined ? {} : { state }),
  });
}
