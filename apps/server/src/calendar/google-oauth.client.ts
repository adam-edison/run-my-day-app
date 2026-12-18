import { z } from 'zod';

import type {
  AppConfig,
  GoogleCalendarConfig,
  GoogleCalendarCredentials,
} from '../app-config.domain';
import {
  type AuthorizationRequest,
  type CodeExchange,
  GOOGLE_CALENDAR_SCOPES,
  type GoogleGrant,
  type GoogleOAuthClientInterface,
} from './calendar.domain';
import {
  CalendarNotConfiguredError,
  GoogleClientRefusedError,
  GoogleGrantRejectedError,
  GoogleRequestError,
} from './calendar.error';

const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

const tokenResponseSchema = z.looseObject({
  refresh_token: z.string().min(1),
  scope: z.string(),
});

const accessTokenResponseSchema = z.looseObject({ access_token: z.string().min(1) });

const rejectedGrantResponseSchema = z.looseObject({
  error: z.enum(['invalid_grant', 'unauthorized_client']),
});

const refusedClientResponseSchema = z.looseObject({
  error: z.enum(['invalid_client', 'deleted_client']),
});

export class GoogleOAuthClient implements GoogleOAuthClientInterface {
  private readonly googleCalendar: GoogleCalendarConfig;

  constructor({ config }: { config: AppConfig }) {
    this.googleCalendar = config.googleCalendar;
  }

  createAuthorizationUrl({ state, codeChallenge }: AuthorizationRequest): string {
    const { clientId } = this.requireCredentials();
    const { redirectUri, endpoints } = this.googleCalendar;
    const url = new URL(endpoints.authorization);
    url.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: GOOGLE_CALENDAR_SCOPES.join(' '),
      access_type: 'offline',
      prompt: 'consent',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    }).toString();
    return url.toString();
  }

  async exchangeCode({ code, codeVerifier }: CodeExchange): Promise<GoogleGrant> {
    const credentials = this.requireCredentials();
    const { redirectUri } = this.googleCalendar;
    const { response, body } = await this.requestToken('token', {
      grant_type: 'authorization_code',
      code,
      code_verifier: codeVerifier,
      client_id: credentials.clientId,
      client_secret: credentials.clientSecret,
      redirect_uri: redirectUri,
    });

    if (!response.ok) {
      throw new GoogleRequestError(`Google answered the token request with ${response.status}`);
    }

    const grant = tokenResponseSchema.safeParse(body);

    if (!grant.success) {
      throw new GoogleRequestError('Google sent a token answer without a refresh token', {
        cause: grant.error,
      });
    }

    return { refreshToken: grant.data.refresh_token, scopes: grant.data.scope.split(' ') };
  }

  async revokeToken(token: string): Promise<void> {
    await this.post('revoke', this.googleCalendar.endpoints.revoke, { token });
  }

  async refreshAccessToken(refreshToken: string): Promise<string> {
    const credentials = this.requireCredentials();
    const { response, body } = await this.requestToken('refresh', {
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: credentials.clientId,
      client_secret: credentials.clientSecret,
    });

    if (rejectedGrantResponseSchema.safeParse(body).success) {
      throw new GoogleGrantRejectedError();
    }

    const answer = accessTokenResponseSchema.safeParse(body);

    if (!response.ok || !answer.success) {
      throw new GoogleRequestError(`Google answered the refresh request with ${response.status}`);
    }

    return answer.data.access_token;
  }

  private async requestToken(
    request: string,
    fields: Record<string, string>
  ): Promise<{ response: Response; body: unknown }> {
    const response = await this.send(request, this.googleCalendar.endpoints.token, fields);
    const body = await this.readJson(request, response);

    if (refusedClientResponseSchema.safeParse(body).success) {
      throw new GoogleClientRefusedError();
    }

    return { response, body };
  }

  private async readJson(request: string, response: Response): Promise<unknown> {
    try {
      return await response.json();
    } catch (error) {
      throw new GoogleRequestError(
        `Google sent a ${request} answer with ${response.status} that is not JSON`,
        {
          cause: error,
        }
      );
    }
  }

  private requireCredentials(): GoogleCalendarCredentials {
    const { credentials } = this.googleCalendar;

    if (credentials === null) {
      throw new CalendarNotConfiguredError();
    }

    return credentials;
  }

  private async post(
    request: string,
    address: string,
    fields: Record<string, string>
  ): Promise<Response> {
    const response = await this.send(request, address, fields);

    if (!response.ok) {
      throw new GoogleRequestError(
        `Google answered the ${request} request with ${response.status}`
      );
    }

    return response;
  }

  private async send(
    request: string,
    address: string,
    fields: Record<string, string>
  ): Promise<Response> {
    const body = new URLSearchParams(fields);
    const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS);

    try {
      return await fetch(address, { method: 'POST', body, signal });
    } catch (error) {
      throw new GoogleRequestError(`Google did not answer the ${request} request`, {
        cause: error,
      });
    }
  }
}
