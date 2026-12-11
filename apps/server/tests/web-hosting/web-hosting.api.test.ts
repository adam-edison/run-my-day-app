import request from 'supertest';
import { describe, expect, it } from 'vitest';

import rootPackage from '../../../../package.json' with { type: 'json' };
import { createTestApp } from '../_fixtures/test-app.container';
import { createWebApp, toServedPage } from '../_fixtures/web-hosting/web-app';

describe('web hosting', () => {
  describe('without a web build folder', () => {
    it('returns 404 for a web app route', async () => {
      const app = createTestApp();
      const response = await request(app).get('/sign-in');

      expect(response.status).toBe(404);
    });
  });

  describe('with a web build folder', () => {
    it('sends cross-origin isolation headers', async () => {
      const appScript = "document.title = 'Run My Day';";
      const app = createWebApp({ indexPage: '<div id="root"></div>', appScript });
      const response = await request(app).get('/assets/app.js');
      const servedPage = toServedPage(response);

      expect(servedPage).toEqual({
        status: 200,
        text: appScript,
        embedderPolicy: 'credentialless',
        openerPolicy: 'same-origin',
      });
    });

    it('serves the app page for a deep link', async () => {
      const indexPage = '<div id="root"></div>';
      const app = createWebApp({ indexPage, appScript: "document.title = 'Run My Day';" });
      const response = await request(app).get('/sign-in');
      const servedPage = toServedPage(response);

      expect(servedPage).toEqual({
        status: 200,
        text: indexPage,
        embedderPolicy: 'credentialless',
        openerPolicy: 'same-origin',
      });
    });

    it('returns JSON 404 for unknown RPC routes', async () => {
      const app = createWebApp({
        indexPage: '<div id="root"></div>',
        appScript: "document.title = 'Run My Day';",
      });
      const response = await request(app).get('/rpc/nope');

      expect({ status: response.status, body: response.body }).toEqual({
        status: 404,
        body: { error: 'Not found' },
      });
    });

    it('serves the health API from the same app', async () => {
      const app = createWebApp({ indexPage: '<div id="root"></div>', appScript: '' });
      const response = await request(app).get('/api/health');

      expect({ status: response.status, body: response.body }).toEqual({
        status: 200,
        body: { status: 'ok', version: rootPackage.version },
      });
    });

    it('returns 404 for a missing script', async () => {
      const app = createWebApp({ indexPage: '<div id="root"></div>', appScript: '' });
      const response = await request(app).get('/assets/missing.js');

      expect(response.status).toBe(404);
    });
  });
});
