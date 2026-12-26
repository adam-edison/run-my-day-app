import { createHash, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { text } from 'node:stream/consumers';

import type { GoogleEndpoints } from '../../../src/app-config.domain';
import { CALENDAR_LIST_PATH, GoogleCalendarListFake, sendJson } from './google-calendar-list.fake';
import { GoogleCalendarEventsFake } from './google-calendar-events.fake';
import { GoogleCalendarWatchFake, isWatchPath } from './google-calendar-watch.fake';

export const FAKE_GOOGLE_CLIENT_ID = 'fake-client-id.apps.googleusercontent.com';

export const FAKE_GOOGLE_CLIENT_SECRET = 'fake-client-secret';

export const FAKE_TOKEN_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64');

export const EVENTS_SCOPE = 'https://www.googleapis.com/auth/calendar.events.readonly';

export const CALENDAR_LIST_SCOPE = 'https://www.googleapis.com/auth/calendar.calendarlist.readonly';

export type ConsentAnswer = 'allow' | 'deny' | 'calendarListOnly';

interface IssuedCode {
  codeChallenge: string;
  redirectUri: string;
  scopes: string[];
}

export type RefusedClientError = 'invalid_client' | 'unauthorized_client' | 'deleted_client';

export class GoogleServiceFake {
  consentAnswer: ConsentAnswer = 'allow';
  failsTokenExchange = false;
  failsRevoke = false;
  refusedClientError: RefusedClientError | null = null;
  readonly calendarList = new GoogleCalendarListFake();
  readonly calendarEvents = new GoogleCalendarEventsFake();
  readonly calendarWatch = new GoogleCalendarWatchFake();
  readonly authorizationRequests: URLSearchParams[] = [];
  readonly issuedRefreshTokens: string[] = [];
  readonly revokedTokens: string[] = [];
  private readonly rejectedRefreshTokens = new Set<string>();
  private readonly issuedCodes = new Map<string, IssuedCode>();
  private readonly server: Server;
  private origin = '';

  constructor() {
    this.server = createServer((request, response) => {
      void this.answer(request, response);
    });
  }

  get endpoints(): GoogleEndpoints {
    return toFakeGoogleEndpoints(this.origin);
  }

  get address(): string {
    return this.origin;
  }

  async start(): Promise<void> {
    this.server.listen(0, '127.0.0.1');
    await once(this.server, 'listening');
    const address = this.server.address();

    if (address === null || typeof address === 'string') {
      throw new Error('Expected an HTTP server address');
    }

    this.origin = `http://127.0.0.1:${address.port}`;
  }

  rejectIssuedRefreshTokens(): void {
    for (const token of this.issuedRefreshTokens) {
      this.rejectedRefreshTokens.add(token);
    }
  }

  async stop(): Promise<void> {
    this.server.closeAllConnections();
    await this.server[Symbol.asyncDispose]();
  }

  private async answer(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? '/', this.origin);

    if (url.pathname === '/o/oauth2/v2/auth') {
      this.answerConsent(url.searchParams, response);
      return;
    }

    if (url.pathname === CALENDAR_LIST_PATH) {
      this.calendarList.answer(request, url.searchParams, response);
      return;
    }

    if (/^\/calendar\/v3\/calendars\/[^/]+\/events$/.test(url.pathname)) {
      await this.calendarEvents.handle(request, url, response);
      return;
    }

    if (isWatchPath(url.pathname)) {
      await this.calendarWatch.handle(request, url, response);
      return;
    }

    const form = await readForm(request);

    if (url.pathname === '/token') {
      this.answerToken(form, response);
      return;
    }

    this.answerRevoke(form, response);
  }

  private answerConsent(parameters: URLSearchParams, response: ServerResponse): void {
    this.authorizationRequests.push(parameters);
    const redirectUri = parameters.get('redirect_uri') ?? '';
    const callback = new URL(redirectUri);
    callback.searchParams.set('state', parameters.get('state') ?? '');

    if (this.consentAnswer === 'deny') {
      callback.searchParams.set('error', 'access_denied');
    } else {
      const code = randomUUID();
      const scopes =
        this.consentAnswer === 'allow'
          ? [EVENTS_SCOPE, CALENDAR_LIST_SCOPE]
          : [CALENDAR_LIST_SCOPE];
      const codeChallenge = parameters.get('code_challenge') ?? '';
      this.issuedCodes.set(code, { codeChallenge, redirectUri, scopes });
      callback.searchParams.set('code', code);
      callback.searchParams.set('scope', scopes.join(' '));
    }

    response.writeHead(302, { Location: callback.toString() }).end();
  }

  private answerToken(form: URLSearchParams, response: ServerResponse): void {
    if (form.get('grant_type') === 'refresh_token') {
      this.answerRefresh(form, response);
      return;
    }

    this.answerCodeExchange(form, response);
  }

  private answerCodeExchange(form: URLSearchParams, response: ServerResponse): void {
    const issuedCode = this.issuedCodes.get(form.get('code') ?? '');
    const verifier = form.get('code_verifier') ?? '';
    const challenge = createHash('sha256').update(verifier).digest('base64url');
    const isValid =
      issuedCode !== undefined &&
      issuedCode.codeChallenge === challenge &&
      issuedCode.redirectUri === form.get('redirect_uri');

    if (this.isRefusedClient(form)) {
      this.sendRefusedClient(response);
      return;
    }

    if (this.failsTokenExchange) {
      sendJson(response, 500, { error: 'internal_failure' });
      return;
    }

    if (!isValid) {
      sendJson(response, 400, { error: 'invalid_grant' });
      return;
    }

    this.issuedCodes.delete(form.get('code') ?? '');
    const refreshToken = `fake-refresh-token-${randomUUID()}`;
    this.issuedRefreshTokens.push(refreshToken);
    sendJson(response, 200, {
      access_token: `fake-access-token-${randomUUID()}`,
      expires_in: 3599,
      refresh_token: refreshToken,
      scope: issuedCode.scopes.join(' '),
      token_type: 'Bearer',
    });
  }

  private isRefusedClient(form: URLSearchParams): boolean {
    const isKnownClient =
      form.get('client_id') === FAKE_GOOGLE_CLIENT_ID &&
      form.get('client_secret') === FAKE_GOOGLE_CLIENT_SECRET;
    return this.refusedClientError !== null || !isKnownClient;
  }

  private sendRefusedClient(response: ServerResponse): void {
    const error = this.refusedClientError ?? 'invalid_client';
    sendJson(response, 401, { error, error_description: 'Unauthorized' });
  }

  private answerRefresh(form: URLSearchParams, response: ServerResponse): void {
    if (this.isRefusedClient(form)) {
      this.sendRefusedClient(response);
      return;
    }

    const refreshToken = form.get('refresh_token') ?? '';
    const isValid =
      this.issuedRefreshTokens.includes(refreshToken) &&
      !this.rejectedRefreshTokens.has(refreshToken) &&
      !this.revokedTokens.includes(refreshToken);

    if (!isValid) {
      sendJson(response, 400, { error: 'invalid_grant' });
      return;
    }

    const accessToken = this.calendarList.issueAccessToken();
    this.calendarEvents.issueAccessToken(accessToken);
    this.calendarWatch.allowAccessToken(accessToken, refreshToken);
    sendJson(response, 200, { access_token: accessToken, expires_in: 3599, token_type: 'Bearer' });
  }

  private answerRevoke(form: URLSearchParams, response: ServerResponse): void {
    if (this.failsRevoke) {
      sendJson(response, 503, { error: 'unavailable' });
      return;
    }

    this.revokedTokens.push(form.get('token') ?? '');
    sendJson(response, 200, {});
  }
}

export function toFakeGoogleEndpoints(origin: string): GoogleEndpoints {
  return {
    authorization: `${origin}/o/oauth2/v2/auth`,
    token: `${origin}/token`,
    revoke: `${origin}/revoke`,
    calendar: `${origin}/calendar/v3`,
  };
}

async function readForm(request: IncomingMessage): Promise<URLSearchParams> {
  const body = await text(request);
  return new URLSearchParams(body);
}
