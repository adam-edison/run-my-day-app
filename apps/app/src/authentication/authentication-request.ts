export const UNREACHABLE_MESSAGE = 'The server cannot be reached';

interface AuthenticationError {
  message?: string;
  statusText: string;
}

interface AuthenticationResult {
  error: AuthenticationError | null;
}

export interface AuthenticationRequest {
  send: () => Promise<AuthenticationResult>;
  unreachableMessage: string;
}

export async function findRequestErrorMessage(
  request: AuthenticationRequest
): Promise<string | null> {
  const { error } = await sendRequest(request);

  if (error === null) {
    return null;
  }

  return error.message ?? error.statusText;
}

async function sendRequest(request: AuthenticationRequest): Promise<AuthenticationResult> {
  try {
    return await request.send();
  } catch (error) {
    return toUnreachableServerResult(error, request.unreachableMessage);
  }
}

function toUnreachableServerResult(error: unknown, message: string): AuthenticationResult {
  if (!(error instanceof TypeError)) {
    throw error;
  }

  return { error: { message, statusText: 'Network error' } };
}
