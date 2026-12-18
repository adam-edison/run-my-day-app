import type { IncomingMessage, ServerResponse } from 'node:http';

import { sendJson } from './google-calendar-list.fake';

interface FakeGoogleEvent {
  id?: string;
  status?: string;
  summary?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
}

export interface FakeCalendarEvents {
  calendarId: string;
  events: FakeGoogleEvent[];
}

export interface CalendarEventsRequest {
  calendarId: string;
  authorization: string;
  timeMin: string | null;
  timeMax: string | null;
  singleEvents: string | null;
  orderBy: string | null;
  pageToken: string | null;
}

export class GoogleCalendarEventsFake {
  fails = false;
  pageSize = 2500;
  calendars: FakeCalendarEvents[] = [];
  readonly requests: CalendarEventsRequest[] = [];
  private readonly accessTokens = new Set<string>();

  issueAccessToken(
    accessToken = `fake-access-token-${Math.random().toString(16).slice(2)}`
  ): string {
    this.accessTokens.add(accessToken);
    return accessToken;
  }

  handle(request: IncomingMessage, url: URL, response: ServerResponse): void {
    const match = /^\/calendar\/v3\/calendars\/([^/]+)\/events$/.exec(url.pathname);
    const calendarIdMatch = match?.[1] ?? '';
    this.writeEventsResponse({ request, url, response, calendarIdMatch });
  }

  private hasAccessToken(accessToken: string): boolean {
    return this.accessTokens.has(accessToken);
  }

  private writeEventsResponse({
    request,
    url,
    response,
    calendarIdMatch,
  }: {
    request: IncomingMessage;
    url: URL;
    response: ServerResponse;
    calendarIdMatch: string;
  }): void {
    const authorization = request.headers.authorization ?? '';
    const accessToken = authorization.replace(/^Bearer /, '');
    const calendarId = decodeURIComponent(calendarIdMatch);
    this.requests.push({
      calendarId,
      authorization,
      timeMin: url.searchParams.get('timeMin'),
      timeMax: url.searchParams.get('timeMax'),
      singleEvents: url.searchParams.get('singleEvents'),
      orderBy: url.searchParams.get('orderBy'),
      pageToken: url.searchParams.get('pageToken'),
    });

    if (this.fails) {
      sendJson(response, 503, { error: { code: 503, message: 'Backend Error' } });
      return;
    }

    if (!this.hasAccessToken(accessToken)) {
      sendJson(response, 401, { error: { code: 401, message: 'Invalid Credentials' } });
      return;
    }

    const calendar = this.calendars.find(entry => entry.calendarId === calendarId);
    const items = (calendar?.events ?? []).filter(event => this.isInWindow(event, url));
    const start = Number(url.searchParams.get('pageToken') ?? '0');
    const end = start + this.pageSize;
    const nextPage = end < items.length ? { nextPageToken: String(end) } : {};
    sendJson(response, 200, {
      kind: 'calendar#events',
      items: items.slice(start, end),
      ...nextPage,
    });
  }

  private isInWindow(event: FakeGoogleEvent, url: URL): boolean {
    const windowStart = Date.parse(url.searchParams.get('timeMin') ?? '');
    const windowEnd = Date.parse(url.searchParams.get('timeMax') ?? '');
    const start = toMoment(event.start);
    const end = toMoment(event.end);
    const isKnown = ![windowStart, windowEnd, start, end].some(Number.isNaN);
    return !isKnown || (end > windowStart && start < windowEnd);
  }
}

function toMoment(moment: { dateTime?: string; date?: string } | undefined): number {
  return Date.parse(moment?.dateTime ?? moment?.date ?? '');
}
