import { ServerRequestError } from '../server-connection.error';

const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

export async function fetchWithDeadline(
  input: string | URL | Request,
  init?: RequestInit
): Promise<Response> {
  const deadline = AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS);
  const callerSignal = init?.signal ?? (input instanceof Request ? input.signal : null);
  const signal = callerSignal ? AbortSignal.any([callerSignal, deadline]) : deadline;
  try {
    return await fetch(input, { ...init, signal });
  } catch (error) {
    signal.throwIfAborted();
    throw new ServerRequestError(error);
  }
}
