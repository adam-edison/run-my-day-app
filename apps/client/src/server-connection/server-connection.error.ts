export class ServerRequestError extends Error {
  constructor(cause: unknown) {
    super('Server request failed', { cause });
  }
}

export function isServerRequestFailure(error: unknown): boolean {
  if (isTransportFailure(error)) {
    return true;
  }

  if (!(error instanceof Error)) {
    return false;
  }

  return isTransportFailure(error.cause);
}

function isTransportFailure(error: unknown): boolean {
  if (error instanceof ServerRequestError) {
    return true;
  }

  if (!(error instanceof Error)) {
    return false;
  }

  return error.name === 'TimeoutError' || error.name === 'AbortError';
}
