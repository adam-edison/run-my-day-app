import type { IncomingHttpHeaders, IncomingMessage, ServerResponse } from 'node:http';

export interface SignedInUser {
  id: string;
}

export interface AuthenticationClientInterface {
  handleRequest(request: IncomingMessage, response: ServerResponse): Promise<void>;
  findSignedInUserOrThrow(headers: IncomingHttpHeaders): Promise<SignedInUser>;
}

export class UnauthorizedError extends Error {
  constructor() {
    super('Unauthorized');
    this.name = 'UnauthorizedError';
  }
}

export function checkUnauthorizedError(error: unknown): asserts error is UnauthorizedError {
  if (error instanceof UnauthorizedError) {
    return;
  }

  throw error;
}
