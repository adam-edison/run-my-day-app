import type { Express } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { TEST_CONFIG } from '../_fixtures/server-config';
import { createFolderWithFiles } from '../_fixtures/temp-folder';
import { createTestApp } from '../_fixtures/test-app-container';

const indexPage = '<div id="root"></div>';
const appScript = "document.title = 'Run My Day';";

const isolationHeaders = {
  embedderPolicy: 'credentialless',
  openerPolicy: 'same-origin',
};

function createWebApp(): Express {
  const webDirectory = createFolderWithFiles({
    'index.html': indexPage,
    'assets/app.js': appScript,
  });
  const config = { ...TEST_CONFIG, webDirectory };
  return createTestApp(config);
}

function toServedPage(response: request.Response) {
  return {
    status: response.status,
    text: response.text,
    embedderPolicy: response.headers['cross-origin-embedder-policy'],
    openerPolicy: response.headers['cross-origin-opener-policy'],
  };
}

describe('without a web build folder', () => {
  it('does not serve web app pages', async () => {
    const app = createTestApp();
    const response = await request(app).get('/routines/morning');
    expect(response.status).toBe(404);
  });
});

describe('with a web build folder', () => {
  it('serves a file with isolation headers', async () => {
    const app = createWebApp();
    const response = await request(app).get('/assets/app.js');
    const servedPage = toServedPage(response);
    expect(servedPage).toEqual({ status: 200, text: appScript, ...isolationHeaders });
  });

  it('serves the app page for a deep link', async () => {
    const app = createWebApp();
    const response = await request(app).get('/routines/morning');
    const servedPage = toServedPage(response);
    expect(servedPage).toEqual({ status: 200, text: indexPage, ...isolationHeaders });
  });

  it('answers JSON 404 for unknown API paths', async () => {
    const app = createWebApp();
    const response = await request(app).get('/rpc/nope');
    expect({ status: response.status, body: response.body }).toEqual({
      status: 404,
      body: { error: 'Not found' },
    });
  });
});
