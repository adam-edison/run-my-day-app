import type { AuthenticationRequest } from './authentication.domain';

export const UNREACHABLE_MESSAGE = 'The server cannot be reached';
const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

export async function findRequestErrorMessage(
  request: AuthenticationRequest
): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MILLISECONDS);
  try {
    const { error } = await request.send(controller.signal);
    if (error === null) {
      return null;
    }

    return error.message || error.statusText || 'The server could not complete the request.';
  } catch (error) {
    if (controller.signal.aborted || error instanceof TypeError) {
      return request.unreachableMessage;
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
