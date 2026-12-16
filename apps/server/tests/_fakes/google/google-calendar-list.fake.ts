import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

export const CALENDAR_LIST_PATH = '/calendar/v3/users/me/calendarList';

export interface FakeCalendarEntry {
  id: string;
  summary: string;
  summaryOverride?: string;
  primary?: boolean;
  hidden?: boolean;
  accessRole?: 'freeBusyReader' | 'reader' | 'writer' | 'owner';
}

export class GoogleCalendarListFake {
  fails = false;
  pageSize = 250;
  calendars: FakeCalendarEntry[] = [
    { id: 'ada@example.com', summary: 'ada@example.com', primary: true },
  ];
  private readonly accessTokens = new Set<string>();

  issueAccessToken(): string {
    const accessToken = `fake-access-token-${randomUUID()}`;
    this.accessTokens.add(accessToken);
    return accessToken;
  }

  answer(request: IncomingMessage, parameters: URLSearchParams, response: ServerResponse): void {
    const authorization = request.headers.authorization ?? '';
    const accessToken = authorization.replace(/^Bearer /, '');

    if (this.fails) {
      sendJson(response, 503, { error: { code: 503, message: 'Backend Error' } });
      return;
    }

    if (!this.accessTokens.has(accessToken)) {
      sendJson(response, 401, { error: { code: 401, message: 'Invalid Credentials' } });
      return;
    }

    const showsHidden = parameters.get('showHidden') === 'true';
    const needsReader = parameters.get('minAccessRole') === 'reader';
    const shown = this.calendars.filter(
      calendar =>
        (showsHidden || calendar.hidden !== true) &&
        (!needsReader || calendar.accessRole !== 'freeBusyReader')
    );
    const start = Number(parameters.get('pageToken') ?? '0');
    const end = start + this.pageSize;
    const nextPage = end < shown.length ? { nextPageToken: String(end) } : {};
    const items = shown.slice(start, end);
    sendJson(response, 200, { kind: 'calendar#calendarList', items, ...nextPage });
  }
}

export function sendJson(response: ServerResponse, status: number, body: object): void {
  const text = JSON.stringify(body);
  response.writeHead(status, { 'Content-Type': 'application/json' }).end(text);
}
