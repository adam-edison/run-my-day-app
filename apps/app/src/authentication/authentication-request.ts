const UNREACHABLE_MESSAGE = 'The server cannot be reached';

interface AuthenticationError {
  message?: string;
  statusText: string;
}

export interface AuthenticationResult {
  error: AuthenticationError | null;
}

export async function findRequestErrorMessage(
  request: Promise<AuthenticationResult>
): Promise<string | null> {
  const { error } = await request.catch(toUnreachableServerResult);

  if (error === null) {
    return null;
  }

  return error.message ?? error.statusText;
}

function toUnreachableServerResult(error: unknown): AuthenticationResult {
  if (!(error instanceof TypeError)) {
    throw error;
  }

  return { error: { message: UNREACHABLE_MESSAGE, statusText: 'Network error' } };
}
