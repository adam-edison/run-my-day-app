import { asClass } from 'awilix';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../../src/app';
import {
  SIGNED_IN_USER,
  SignedInAuthenticationClientFake,
} from '../_fakes/authentication/authentication-client.fake';
import { INFO_LOG_CONFIG } from '../_fixtures/server-config';
import { createTestAppContainer, findLogLines } from '../_fixtures/test-app-container';

function toLogEntry(line: string): unknown {
  return JSON.parse(line);
}

describe('when a request completes', () => {
  it('logs one line with the request ID', async () => {
    const appContainer = createTestAppContainer(INFO_LOG_CONFIG);
    const app = createApp(appContainer);
    const response = await request(app).get('/api/health?secret=query');
    const entries = findLogLines(appContainer).map(toLogEntry);
    expect(entries).toEqual([
      expect.objectContaining({
        level: 30,
        msg: 'request completed',
        request: { id: response.headers['x-request-id'], method: 'GET', url: '/api/health' },
      }),
    ]);
  });
});

describe('with a signed-in user', () => {
  it('logs the user ID with the request', async () => {
    const appContainer = createTestAppContainer(INFO_LOG_CONFIG);
    const signedInClient = asClass(SignedInAuthenticationClientFake).singleton();
    appContainer.register({ authenticationClient: signedInClient });
    const app = createApp(appContainer);
    await request(app).get('/api/health');
    const entries = findLogLines(appContainer).map(toLogEntry);
    expect(entries).toEqual([expect.objectContaining({ userId: SIGNED_IN_USER.id })]);
  });
});
