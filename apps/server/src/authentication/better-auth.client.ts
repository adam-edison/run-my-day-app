import type { IncomingHttpHeaders, IncomingMessage, ServerResponse } from 'node:http';

import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { betterAuth } from 'better-auth';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';

import type { ServerConfig } from '../config';
import type { AuthDatabaseClient } from '../database/auth-database.client';
import * as schema from '../database/schema';
import {
  type AuthenticationClientInterface,
  type SignedInUser,
  UnauthorizedError,
} from './authentication.domain';

const SECONDS_PER_DAY = 86_400;
const SESSION_LIFETIME_DAYS = 365;

interface BetterAuthInput {
  config: ServerConfig;
  authDatabaseClient: AuthDatabaseClient;
}

type BetterAuth = ReturnType<typeof createBetterAuth>;
type NodeHandler = ReturnType<typeof toNodeHandler>;

export class BetterAuthClient implements AuthenticationClientInterface {
  private readonly betterAuth: BetterAuth;
  private readonly nodeHandler: NodeHandler;

  constructor(input: BetterAuthInput) {
    this.betterAuth = createBetterAuth(input);
    this.nodeHandler = toNodeHandler(this.betterAuth);
  }

  async handleRequest(request: IncomingMessage, response: ServerResponse): Promise<void> {
    await this.nodeHandler(request, response);
  }

  async findSignedInUserOrThrow(headers: IncomingHttpHeaders): Promise<SignedInUser> {
    const fetchHeaders = fromNodeHeaders(headers);
    const session = await this.betterAuth.api.getSession({ headers: fetchHeaders });

    if (session === null) {
      throw new UnauthorizedError();
    }

    return { id: session.user.id };
  }
}

function createBetterAuth({ config, authDatabaseClient }: BetterAuthInput) {
  return betterAuth({
    secret: config.authentication.secret,
    database: drizzleAdapter(authDatabaseClient.database, { provider: 'pg', schema }),
    emailAndPassword: { enabled: true },
    session: { expiresIn: SECONDS_PER_DAY * SESSION_LIFETIME_DAYS },
    advanced: { database: { generateId: 'uuid' } },
  });
}
