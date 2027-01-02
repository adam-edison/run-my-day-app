import type { IncomingHttpHeaders, IncomingMessage, ServerResponse } from 'node:http';

export const AUTHENTICATION_PATH = '/api/auth';

export interface SignedInUser {
  id: string;
}

export interface InvitationCodeRepositoryInterface {
  findValidCodeIds(code: string): Promise<string[]>;
}

export interface AuthenticationClientInterface {
  handleRequest(request: IncomingMessage, response: ServerResponse): Promise<void>;
  findSignedInUserOrThrow(headers: IncomingHttpHeaders): Promise<SignedInUser>;
  close(): Promise<void>;
}
