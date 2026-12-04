import type { IncomingHttpHeaders, IncomingMessage, ServerResponse } from 'node:http';

import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { betterAuth } from 'better-auth';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';

import type { ServerConfig } from '../config';
import type { AuthDatabaseClient } from '../database/auth-database.client';
import * as schema from '../database/schema';
import { findClientAddress } from '../request-scope/client-address';
import {
  type AuthenticationClientInterface,
  type SignedInUser,
  UnauthorizedError,
} from './authentication.domain';

const SECONDS_PER_DAY = 86_400;
const SECONDS_PER_HOUR = 3600;
const SESSION_LIFETIME_DAYS = 365;
const MIN_PASSWORD_LENGTH = 16;
const CLIENT_ADDRESS_HEADER = 'x-run-my-day-client-address';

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
    setClientAddressHeader(request);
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

function setClientAddressHeader(request: IncomingMessage): void {
  request.headers[CLIENT_ADDRESS_HEADER] = findClientAddress(request);
}

function createRateLimitOptions(signUpsPerHour: number) {
  const signUpRule = { window: SECONDS_PER_HOUR, max: signUpsPerHour };

  return {
    enabled: true,
    storage: 'memory' as const,
    customRules: { '/sign-up/email': signUpRule },
  };
}

function createAdvancedOptions() {
  return {
    disableOriginCheck: false,
    ipAddress: { ipAddressHeaders: [CLIENT_ADDRESS_HEADER] },
    database: { generateId: 'uuid' as const },
  };
}

function createBetterAuth({ config, authDatabaseClient }: BetterAuthInput) {
  const { secret, baseUrl, signUpsPerHour } = config.authentication;

  return betterAuth({
    secret,
    baseURL: baseUrl,
    database: drizzleAdapter(authDatabaseClient.database, { provider: 'pg', schema }),
    emailAndPassword: { enabled: true, minPasswordLength: MIN_PASSWORD_LENGTH },
    session: { expiresIn: SECONDS_PER_DAY * SESSION_LIFETIME_DAYS },
    rateLimit: createRateLimitOptions(signUpsPerHour),
    advanced: createAdvancedOptions(),
  });
}
