import { describe, expect, it } from 'vitest';

import { RoutineApiClient } from '../../../src/routine/api/routine-api.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('routine editor RPC adapter', () => {
  it('passes on the server’s message when it refuses a routine that contains itself', async () => {
    const message = 'Morning would contain itself: Morning → Cleaning → Morning.';
    const origin = await startHttpServer((_request, response) => {
      response.statusCode = 409;
      response.setHeader('Content-Type', 'application/json');
      response.end(
        JSON.stringify({
          json: { defined: false, code: 'ROUTINE_CONTAINS_ITSELF', status: 409, message },
        })
      );
    });
    const routineApi = new RoutineApiClient({
      serverConnection: new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
      }),
    });
    const { signal } = new AbortController();
    const request = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      name: 'Morning',
      entries: [{ loopCount: 1, routineId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f' }],
    };

    await expect(routineApi.saveRoutine(request, signal)).resolves.toEqual({
      type: 'containsItself',
      message,
    });
  });
});
