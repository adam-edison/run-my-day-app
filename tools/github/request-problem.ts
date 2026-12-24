import { RequestError } from 'octokit';

import { GitHubError } from './github.error';

const MILLISECONDS_PER_SECOND = 1000;
const FALLBACK_WAIT_SECONDS = 60;
const SERVER_ERROR_STATUS = 500;
const LIMIT_STATUSES = [403, 429];
const SIGNED_OUT_STATUS = 401;
const GRAPHQL_LIMIT_MESSAGE = 'GraphQL Rate Limit Exceeded';

type AnswerHeaders = Record<string, string | number | undefined>;

export interface SentRequest {
  isRead: boolean;
  timeoutMilliseconds: number;
}

export function describeRequestProblem(error: unknown, sent: SentRequest): unknown {
  if (!(error instanceof RequestError)) {
    return describeGraphqlLimit(error);
  }

  if (error.response === undefined) {
    return new GitHubError(`${describeNoAnswer(error, sent)}${describeUnsureChange(sent)}`);
  }

  if (error.status >= SERVER_ERROR_STATUS) {
    const problem = `GitHub failed: ${readReason(error)}`;
    return new GitHubError(`${problem}${describeUnsureChange(sent)}`, error.status);
  }

  if (LIMIT_STATUSES.includes(error.status)) {
    const waitSeconds = readLimitWait(error.response.headers, error.message);

    if (waitSeconds !== undefined) {
      return new GitHubError(describeLimit(waitSeconds), error.status);
    }
  }

  if (error.status === SIGNED_OUT_STATUS) {
    const problem = 'GitHub refused the sign-in of gh. Sign in with: gh auth login';
    return new GitHubError(problem, error.status);
  }

  return new GitHubError(`GitHub refused the request: ${readReason(error)}`, error.status);
}

function describeGraphqlLimit(error: unknown): unknown {
  if (!(error instanceof Error) || !error.message.includes(GRAPHQL_LIMIT_MESSAGE)) {
    return error;
  }

  const { response } = error as Error & { response: { headers: AnswerHeaders } };
  return new GitHubError(
    describeLimit(readLimitWait(response.headers, '') ?? FALLBACK_WAIT_SECONDS)
  );
}

function describeLimit(waitSeconds: number): string {
  const retryAt = new Date(Date.now() + waitSeconds * MILLISECONDS_PER_SECOND);
  const time = retryAt.toLocaleTimeString('en-GB');
  return `GitHub's request limit is reached. Try again at ${time}`;
}

function describeNoAnswer(error: RequestError, { timeoutMilliseconds }: SentRequest): string {
  const isTimeout = error.cause instanceof Error && error.cause.name === 'TimeoutError';

  if (isTimeout) {
    const seconds = timeoutMilliseconds / MILLISECONDS_PER_SECOND;
    return `GitHub did not answer within ${seconds} seconds`;
  }

  return `GitHub cannot be reached: ${error.message}`;
}

function describeUnsureChange({ isRead }: SentRequest): string {
  return isRead ? '' : '. The change may still have worked, so look before you send it again';
}

function readLimitWait(headers: AnswerHeaders, message: string): number | undefined {
  const retryAfter = Number(headers['retry-after']);

  if (retryAfter > 0) {
    return retryAfter;
  }

  if (headers['x-ratelimit-remaining'] === '0') {
    const nowSeconds = Date.now() / MILLISECONDS_PER_SECOND;
    return Math.max(Math.ceil(Number(headers['x-ratelimit-reset']) - nowSeconds), 0);
  }

  return /\bsecondary rate\b/i.test(message) ? FALLBACK_WAIT_SECONDS : undefined;
}

function readReason({ response, message, status }: RequestError): string {
  const data = response?.data as { message?: unknown; errors?: unknown } | string | undefined;

  if (typeof data !== 'object' || typeof data.message !== 'string') {
    return message.trim() === '' ? `status ${status}` : message;
  }

  const details = Array.isArray(data.errors) ? data.errors.map(describeDetail) : [];
  return [data.message, ...details].join('. ');
}

function describeDetail(detail: unknown): string {
  const { message, field, code } = detail as Record<string, unknown>;
  return typeof message === 'string' ? message : `${String(field)}: ${String(code)}`;
}
