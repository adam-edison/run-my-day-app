import { randomUUID } from 'node:crypto';

import { Octokit } from 'octokit';

import type { GitHubSettings } from './github.domain';
import { GitHubError } from './github.error';
import { describeRequestProblem } from './request-problem';

const PAGE_SIZE = 100;
const READ_RETRIES = 1;
const NEVER_RETRIED_STATUSES = [400, 401, 403, 404, 409, 410, 422, 429, 451];

export interface GitHubAccess {
  settings: GitHubSettings;
  apiUrl: string;
  timeoutMilliseconds: number;
  longestWaitSeconds: number;
  pauseMilliseconds: number;
  readToken: () => Promise<string>;
}

export interface GitHub {
  access: GitHubAccess;
  settings: GitHubSettings;
  octokit: Octokit;
}

export const FULL_PAGE = { per_page: PAGE_SIZE };

export function connectToGitHub(access: GitHubAccess): GitHub {
  const { settings, apiUrl, timeoutMilliseconds, longestWaitSeconds } = access;
  const onLimit = buildLimitHandler(longestWaitSeconds);
  const octokit = new Octokit({
    baseUrl: apiUrl,
    log: { debug: ignoreLog, info: ignoreLog, warn: ignoreLog, error: ignoreLog },
    request: {
      fetch: (address: string, options: RequestInit) =>
        fetchWholeAnswer(address, {
          ...options,
          signal: AbortSignal.timeout(timeoutMilliseconds),
        }),
    },
    retry: { retries: READ_RETRIES, doNotRetry: NEVER_RETRIED_STATUSES },
    throttle: { id: randomUUID(), onRateLimit: onLimit, onSecondaryRateLimit: onLimit },
  });
  let token: Promise<string> | undefined;

  octokit.hook.wrap('request', async (request, options) => {
    token ??= access.readToken();
    const isRead = options.method === 'GET' || /^\s*query\b/.test(String(options.query));

    try {
      options.headers.authorization = `token ${await token}`;
      options.request = isRead ? options.request : { ...options.request, retries: 0 };
      return await request(options);
    } catch (error) {
      token = undefined;
      throw describeRequestProblem(error, { isRead, timeoutMilliseconds });
    }
  });
  return { access, settings, octokit };
}

export async function askGraphql<Answer>(
  { octokit }: GitHub,
  query: string,
  variables: Record<string, unknown>
): Promise<Answer> {
  try {
    return await octokit.graphql<Answer>(query, variables);
  } catch (error) {
    if (error instanceof Error && error.name === 'GraphqlResponseError') {
      const reason = error.message.split('\n').at(-1)?.replace(/^ - /, '');
      throw new GitHubError(`GitHub refused the request: ${reason}`);
    }

    throw error;
  }
}

async function fetchWholeAnswer(address: string, options: RequestInit): Promise<Response> {
  const response = await fetch(address, options);
  const copy = response.clone();
  await copy.arrayBuffer();
  return response;
}

function buildLimitHandler(
  longestWaitSeconds: number
): (waitSeconds: number, options: { request: { retryCount?: number } }) => boolean {
  return (waitSeconds, { request }) =>
    waitSeconds <= longestWaitSeconds && (request.retryCount ?? 0) === 0;
}

function ignoreLog(): void {}
