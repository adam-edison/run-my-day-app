import { isServerRequestFailure } from '../server-connection/server-connection.error';
import type { AuthenticationRequest } from './authentication.domain';

export const UNREACHABLE_MESSAGE = 'The server cannot be reached';

export async function findRequestErrorMessage(
  request: AuthenticationRequest
): Promise<string | null> {
  try {
    const { error } = await request.send();
    if (error === null) {
      return null;
    }

    return error.message || error.statusText || 'The server could not complete the request.';
  } catch (error) {
    if (isServerRequestFailure(error)) {
      return request.unreachableMessage;
    }
    throw error;
  }
}
