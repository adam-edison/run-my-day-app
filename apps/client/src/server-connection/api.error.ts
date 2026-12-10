export class ServerRequestError extends Error {
  constructor(cause: unknown) {
    super('Server request failed', { cause });
  }
}

export function isServerRequestFailure(error: unknown): boolean {
  return isTransportFailure(error) || (error instanceof Error && isTransportFailure(error.cause));
}

function isTransportFailure(error: unknown): boolean {
  return (
    error instanceof ServerRequestError ||
    (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError'))
  );
}
