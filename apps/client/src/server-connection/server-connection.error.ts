import { ORPCError } from '@orpc/client';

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

export function toRequestRejection<Rejection>(
  error: unknown,
  rejectionByCode: Partial<Record<string, Rejection>>
): { type: 'rejected'; rejection: Rejection } {
  if (!(error instanceof ORPCError)) {
    throw error;
  }

  const rejection = rejectionByCode[error.code];

  if (rejection === undefined) {
    throw error;
  }

  return { type: 'rejected', rejection };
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
