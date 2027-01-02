import type { IncomingHttpHeaders, IncomingMessage, ServerResponse } from 'node:http';

import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import {
  INVITATION_CODE_REFUSED,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
} from '@run-my-day/core/authentication';
import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';

import type { AppConfig } from '../app-config.domain';
import type { ClientAddressClientInterface } from '../client-address/client-address.domain';
import * as schema from '../database/authentication.schema';
import type { DatabaseHandle, DatabasePoolClientInterface } from '../database/database.domain';
import type { LoggerClientInterface } from '../logging/logging.domain';
import {
  AUTHENTICATION_PATH,
  type AuthenticationClientInterface,
  type InvitationCodeRepositoryInterface,
  type SignedInUser,
} from './authentication.domain';
import { UnauthorizedError } from './authentication.error';
import { InvitationCodeRepository } from './invitation-code.repository';

const SECONDS_PER_DAY = 86_400;
const SECONDS_PER_HOUR = 3600;
const SESSION_LIFETIME_DAYS = 365;
const CLIENT_ADDRESS_HEADER = 'x-run-my-day-client-address';

interface BetterAuthClientInput {
  config: AppConfig;
  databasePoolClient: DatabasePoolClientInterface;
  clientAddressClient: ClientAddressClientInterface;
  loggerClient: LoggerClientInterface;
}

export class BetterAuthClient implements AuthenticationClientInterface {
  private readonly betterAuth;
  private readonly nodeHandler;
  private readonly clientAddressClient: ClientAddressClientInterface;
  private readonly authDatabase: DatabaseHandle;
  private readonly invitationCodeRepository: InvitationCodeRepositoryInterface;
  private readonly isInvitationCodeRequired: boolean;

  constructor(input: BetterAuthClientInput) {
    const { authUrl, timeoutMilliseconds } = input.config.database;
    this.authDatabase = input.databasePoolClient.openDatabase({
      url: authUrl,
      timeoutMilliseconds,
    });
    this.invitationCodeRepository = new InvitationCodeRepository({
      databaseClient: this.authDatabase,
    });
    this.isInvitationCodeRequired = input.config.authentication.isInvitationCodeRequired;
    this.betterAuth = this.createBetterAuth(input);
    this.nodeHandler = toNodeHandler(this.betterAuth);
    this.clientAddressClient = input.clientAddressClient;
  }

  async handleRequest(request: IncomingMessage, response: ServerResponse): Promise<void> {
    request.headers[CLIENT_ADDRESS_HEADER] = this.clientAddressClient.findClientAddress(request);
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

  close(): Promise<void> {
    return this.authDatabase.close();
  }

  private createBetterAuth({ config, loggerClient }: BetterAuthClientInput) {
    const { secret, baseUrl, trustedOrigins, signUpsPerHour } = config.authentication;
    const signUpRule = { window: SECONDS_PER_HOUR, max: signUpsPerHour };

    return betterAuth({
      secret,
      baseURL: baseUrl,
      trustedOrigins,
      basePath: AUTHENTICATION_PATH,
      logger: this.createBetterAuthLogger(loggerClient),
      database: drizzleAdapter(this.authDatabase.database, { provider: 'pg', schema }),
      emailAndPassword: {
        enabled: true,
        minPasswordLength: MIN_PASSWORD_LENGTH,
        maxPasswordLength: MAX_PASSWORD_LENGTH,
      },
      user: {
        additionalFields: {
          invitationCodeId: { type: 'string', required: false, input: false, returned: false },
        },
      },
      databaseHooks: {
        user: {
          create: { before: (_user, context) => this.findInvitation(context?.body) },
        },
      },
      session: { expiresIn: SECONDS_PER_DAY * SESSION_LIFETIME_DAYS },
      rateLimit: {
        enabled: true,
        storage: 'memory',
        customRules: { '/sign-up/email': signUpRule },
      },
      advanced: {
        disableOriginCheck: false,
        ipAddress: { ipAddressHeaders: [CLIENT_ADDRESS_HEADER] },
        database: { generateId: 'uuid' },
      },
    });
  }

  private async findInvitation(body: unknown) {
    if (!this.isInvitationCodeRequired) {
      return;
    }

    const code = this.readInvitationCode(body);
    const [invitationCodeId] = await this.invitationCodeRepository.findValidCodeIds(code);

    if (invitationCodeId === undefined) {
      throw new APIError('FORBIDDEN', {
        code: INVITATION_CODE_REFUSED,
        message: 'The invitation code is not valid',
      });
    }

    return { data: { invitationCodeId } };
  }

  private readInvitationCode(body: unknown): string {
    const hasCode = typeof body === 'object' && body !== null && 'invitationCode' in body;
    return hasCode && typeof body.invitationCode === 'string' ? body.invitationCode : '';
  }

  private createBetterAuthLogger(loggerClient: LoggerClientInterface) {
    return {
      log(level: string, message: string, ...details: unknown[]): void {
        if (level === 'error') {
          const [cause] = details;
          loggerClient.error(new Error(message, { cause }), 'Better Auth request failed');
          return;
        }

        loggerClient.warn('Better Auth reported a problem', { level, betterAuthMessage: message });
      },
    };
  }
}
