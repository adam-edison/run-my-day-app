import { asClass } from 'awilix';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { FailingHealthServiceFake } from '../_fakes/health/failing-health-service.fake';
import { createFailingRouteApp } from '../_fixtures/error-handling/failing-route-app';
import { createTestAppContainer } from '../_fixtures/test-app.container';

describe('internal error', () => {
  describe('when an API procedure throws an error', () => {
    it('answers 500 without the error text and logs the error', async () => {
      const { appContainer, loggerClient } = createTestAppContainer();
      appContainer.register({ healthService: asClass(FailingHealthServiceFake).singleton() });
      const app = appContainer.cradle.appRouter.createApp();
      const response = await request(app).get('/api/health');
      const errorLines = loggerClient.lines.filter(line => line.level === 'error');

      expect({
        status: response.status,
        hasErrorText: response.text.includes('secret-volume'),
        errorMessages: errorLines.map(line => line.message),
      }).toEqual({ status: 500, hasErrorText: false, errorMessages: ['API procedure failed'] });
    });
  });

  describe('when an Express route throws an error', () => {
    it('answers a JSON 500 without the error text and logs the error', async () => {
      const { appContainer, loggerClient } = createTestAppContainer();
      const app = createFailingRouteApp(appContainer);
      const response = await request(app).get('/failing');
      const errorLines = loggerClient.lines.filter(line => line.level === 'error');

      expect({
        status: response.status,
        body: response.body,
        errorMessages: errorLines.map(line => line.message),
      }).toEqual({
        status: 500,
        body: { error: 'Internal server error' },
        errorMessages: ['Request failed'],
      });
    });
  });
});
