import type { Express } from 'express';
import type request from 'supertest';

import { TEST_CONFIG } from '../server-config';
import { createFolderWithFiles } from '../temp-folder';
import { createTestApp } from '../test-app.container';
import type { WebBuild } from './web-hosting.domain';

export function createWebApp({ indexPage, appScript }: WebBuild): Express {
  const webDirectory = createFolderWithFiles({
    'index.html': indexPage,
    'assets/app.js': appScript,
  });
  const config = { ...TEST_CONFIG, webDirectory };
  return createTestApp(config);
}

export function toServedPage(response: request.Response) {
  return {
    status: response.status,
    text: response.text,
    embedderPolicy: response.headers['cross-origin-embedder-policy'],
    openerPolicy: response.headers['cross-origin-opener-policy'],
  };
}
