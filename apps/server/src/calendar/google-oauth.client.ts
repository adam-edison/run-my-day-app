import { z } from 'zod';

import type { AppConfig, GoogleCalendarConfig } from '../app-config.domain';
import type { CodeExchange, GoogleGrant, GoogleOAuthClientInterface } from './calendar.domain';
import { CalendarNotConfiguredError, GoogleRequestError } from './calendar.error';

const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

const tokenResponseSchema = z.looseObject({
  refresh_token: z.string().min(1),
  scope: z.string(),
});

export class GoogleOAuthClient implements GoogleOAuthClientInterface {
  private readonly googleCalendar: GoogleCalendarConfig;

  constructor({ config }: { config: AppConfig }) {
    this.googleCalendar = config.googleCalendar;
  }

  async exchangeCode({ code, codeVerifier }: CodeExchange): Promise<GoogleGrant> {
    const { credentials, redirectUri, endpoints } = this.googleCalendar;

    if (credentials === null) {
      throw new CalendarNotConfiguredError();
    }

    const response = await this.post('token', endpoints.token, {
      grant_type: 'authorization_code',
      code,
      code_verifier: codeVerifier,
      client_id: credentials.clientId,
      client_secret: credentials.clientSecret,
      redirect_uri: redirectUri,
    });
    const body: unknown = await response.json();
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
