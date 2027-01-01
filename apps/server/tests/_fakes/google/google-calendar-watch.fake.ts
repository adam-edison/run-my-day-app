import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { json } from 'node:stream/consumers';

import { sendJson } from './google-calendar-list.fake';

const CHANNEL_STOP_PATH = '/calendar/v3/channels/stop';

const WATCH_PATTERN = /^\/calendar\/v3\/calendars\/([^/]+)\/events\/watch$/;

const WEEK_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;

interface FakeChannel {
  calendarId: string;
  channelId: string;
  channelToken: string;
  resourceId: string;
  address: string;
  account: string;
}

interface ChannelBody {
  id: string;
  token?: string;
  address?: string;
  resourceId?: string;
}

interface StartRequest {
  body: ChannelBody;
  account: string;
  url: URL;
}

export class GoogleCalendarWatchFake {
  account = 'ada@example.com';
  failsStart = false;
  refusedCalendarIds: string[] = [];
  failsStop = false;
  readonly startedChannels: FakeChannel[] = [];
  readonly stoppedChannelIds: string[] = [];
  private readonly accountsByRefreshToken = new Map<string, string>();
  private readonly accountsByAccessToken = new Map<string, string>();

  allowAccessToken(accessToken: string, refreshToken: string): void {
    const account = this.accountsByRefreshToken.get(refreshToken) ?? this.account;
    this.accountsByRefreshToken.set(refreshToken, account);
    this.accountsByAccessToken.set(accessToken, account);
  }

  async handle(request: IncomingMessage, url: URL, response: ServerResponse): Promise<void> {
    const body = (await json(request)) as ChannelBody;
    const accessToken = (request.headers.authorization ?? '').replace(/^Bearer /, '');

    const account = this.accountsByAccessToken.get(accessToken);

    if (account === undefined) {
      sendJson(response, 401, { error: { code: 401, message: 'Invalid Credentials' } });
      return;
    }

    if (url.pathname === CHANNEL_STOP_PATH) {
      this.answerStop(body, account, response);
      return;
    }

    this.answerStart({ body, account, url }, response);
  }

  private answerStart({ body, account, url }: StartRequest, response: ServerResponse): void {
    const { id: channelId, token: channelToken = '', address = '' } = body;

    const calendarId = decodeURIComponent(WATCH_PATTERN.exec(url.pathname)?.[1] ?? '');
    const isRefused = this.failsStart || this.refusedCalendarIds.includes(calendarId);

    if (isRefused || !address.startsWith('https://')) {
      sendJson(response, 400, { error: { code: 400, message: 'WebHook callback must be HTTPS' } });
      return;
    }

    const resourceId = `fake-resource-${randomUUID()}`;
    const expiration = String(Date.now() + WEEK_MILLISECONDS);
    this.startedChannels.push({
      calendarId,
      channelId,
      channelToken,
      resourceId,
      address,
      account,
    });
    sendJson(response, 200, { kind: 'api#channel', id: channelId, resourceId, expiration });
  }

  private answerStop(
    { id, resourceId }: ChannelBody,
    account: string,
    response: ServerResponse
  ): void {
    const isKnown = this.startedChannels.some(
      channel =>
        channel.channelId === id && channel.resourceId === resourceId && channel.account === account
    );

    if (this.failsStop) {
      sendJson(response, 503, { error: { code: 503, message: 'Backend Error' } });
      return;
    }

    if (!isKnown) {
      sendJson(response, 404, { error: { code: 404, message: 'Channel not found' } });
      return;
    }

    this.stoppedChannelIds.push(id);
    response.writeHead(204).end();
  }
}

export function isWatchPath(pathname: string): boolean {
  return pathname === CHANNEL_STOP_PATH || WATCH_PATTERN.test(pathname);
}
