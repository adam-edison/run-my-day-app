import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createClosingApp } from '../_fixtures/request-logging/closing-app';
import { createTestAppContainer } from '../_fixtures/test-app.container';

describe('request logging', () => {
  describe('when a request with a query string completes', () => {
    it('logs the path without the query string', async () => {
      const { appContainer, loggerClient } = createTestAppContainer();
      const app = appContainer.cradle.appRouter.createApp();
      const response = await request(app).get('/api/health?secret=query');
      const requestId = response.headers['x-request-id'];

      expect(loggerClient.lines).toEqual([
        {
          level: 'info',
          message: 'Request completed',
          details: {
            request: { id: requestId, method: 'GET', url: '/api/health' },
            response: { statusCode: response.status },
            responseTime: expect.any(Number),
          },
        },
      ]);
    });
  });

  describe('when the connection closes early', () => {
    it('logs one request aborted line', async () => {
      const { appContainer, loggerClient } = createTestAppContainer();
      const app = createClosingApp(appContainer);
      const isConnectionClosed = await request(app)
        .get('/closed')
        .then(
          () => false,
          () => true
        );
      const messages = loggerClient.lines.map(line => line.message);

      expect({ isConnectionClosed, messages }).toEqual({
        isConnectionClosed: true,
        messages: ['Request aborted'],
      });
    });
  });
});
