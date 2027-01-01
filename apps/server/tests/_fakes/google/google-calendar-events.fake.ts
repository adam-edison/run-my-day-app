import { EventEmitter, once } from 'node:events';
import type { IncomingMessage, ServerResponse } from 'node:http';

import { sendJson } from './google-calendar-list.fake';

export interface FakeGoogleEvent {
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

export interface HeldAnswers {
  arrived: Promise<unknown>;
  release: () => void;
}

interface AnswerHold {
  waitingFor: number;
  signals: EventEmitter;
}

interface FakeAnswer {
  status: number;
  body: Record<string, unknown>;
}

export class GoogleCalendarEventsFake {
  fails = false;
  failingCalendarIds: string[] = [];
  pageSize = 2500;
  calendars: FakeCalendarEvents[] = [];
  readonly requests: CalendarEventsRequest[] = [];
  private readonly accessTokens = new Set<string>();
  private hold: AnswerHold | null = null;

  holdAnswers(count: number): HeldAnswers {
    const signals = new EventEmitter();
    this.hold = { waitingFor: count, signals };
    return { arrived: once(signals, 'arrived'), release: () => signals.emit('released') };
  }

  issueAccessToken(
    accessToken = `fake-access-token-${Math.random().toString(16).slice(2)}`
  ): string {
    this.accessTokens.add(accessToken);
    return accessToken;
  }

  async handle(request: IncomingMessage, url: URL, response: ServerResponse): Promise<void> {
    const match = /^\/calendar\/v3\/calendars\/([^/]+)\/events$/.exec(url.pathname);
    const calendarIdMatch = match?.[1] ?? '';
    const { status, body } = this.createAnswer({ request, url, calendarIdMatch });
    await this.waitForRelease();
    sendJson(response, status, body);
  }

  private async waitForRelease(): Promise<void> {
    const { hold } = this;

    if (hold === null) {
      return;
    }

    const released = once(hold.signals, 'released');
    hold.waitingFor -= 1;

    if (hold.waitingFor === 0) {
      this.hold = null;
      hold.signals.emit('arrived');
    }

    await released;
  }

  private hasAccessToken(accessToken: string): boolean {
    return this.accessTokens.has(accessToken);
  }

  private createAnswer({
    request,
    url,
    calendarIdMatch,
  }: {
    request: IncomingMessage;
    url: URL;
    calendarIdMatch: string;
  }): FakeAnswer {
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

    if (this.fails || this.failingCalendarIds.includes(calendarId)) {
      return { status: 503, body: { error: { code: 503, message: 'Backend Error' } } };
    }

    if (!this.hasAccessToken(accessToken)) {
      return { status: 401, body: { error: { code: 401, message: 'Invalid Credentials' } } };
    }

    const calendar = this.calendars.find(entry => entry.calendarId === calendarId);
    const items = (calendar?.events ?? []).filter(event => this.isInWindow(event, url));
    const start = Number(url.searchParams.get('pageToken') ?? '0');
    const end = start + this.pageSize;
    const nextPage = end < items.length ? { nextPageToken: String(end) } : {};
    return {
      status: 200,
      body: { kind: 'calendar#events', items: items.slice(start, end), ...nextPage },
    };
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
