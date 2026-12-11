import assert from 'node:assert';

import { asValue } from 'awilix';
import { describe, expect, it, vi } from 'vitest';

import {
  createRequestFake,
  createUnflushedResponse,
  ExpressAppFake,
  toExpressApp,
} from '../_fakes/http/express.fake';
import { createTestAppContainer } from '../_fixtures/test-app.container';

describe('RequestLoggingMiddleware', () => {
  describe('when the connection closes before the response data is sent', () => {
    it('logs one request aborted line', () => {
      const { appContainer, loggerClient } = createTestAppContainer();
      const appFake = new ExpressAppFake();
      const app = toExpressApp(appFake);
      appContainer.cradle.requestLoggingMiddleware.register(app);
      const scope = appContainer.createScope();
      scope.register({ requestId: asValue('request-id') });
      const request = createRequestFake(scope);
      const response = createUnflushedResponse();
      const next = vi.fn();
      const [logRequest] = appFake.handlers;

      assert(logRequest);
      logRequest(request, response, next);
      response.emit('close');
      const messages = loggerClient.lines.map(line => line.message);

      expect(messages).toEqual(['Request aborted']);
    });
  });
});
