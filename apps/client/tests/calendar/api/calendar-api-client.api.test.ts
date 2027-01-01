import { json } from 'node:stream/consumers';

import { describe, expect, it, vi } from 'vitest';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { CalendarApiClient } from '../../../src/calendar/api/calendar-api.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('calendar API client', () => {
  it('reports a missing calendar when the server does not find the chosen one', async () => {
    const receive = vi.fn();
    const origin = await startHttpServer(async (request, response) => {
      receive(request.url, await json(request));
      const error = { defined: false, code: 'NOT_FOUND', status: 404, message: 'Not Found' };
      response.statusCode = 404;
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify({ json: error }));
    });
    const calendarApi = new CalendarApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck: new ContractVersionCheckClient(),
      }),
    });

    const result = await calendarApi.chooseBlocksCalendars(
      { calendarIds: ['errands-id'] },
      new AbortController().signal
    );

    expect(result).toEqual({ type: 'calendarMissing' });
    expect(receive.mock.calls).toEqual([
      ['/rpc/calendar/chooseBlocksCalendars', { json: { calendarIds: ['errands-id'] } }],
    ]);
  });
});
