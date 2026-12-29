import { once } from 'node:events';
import type { ServerResponse } from 'node:http';
import { text } from 'node:stream/consumers';

import { describe, expect, it } from 'vitest';

import {
  openEventStream,
  startEntrance,
  startEntranceWithoutApp,
} from '../_fixtures/harness/app-copy-entrance';

const TIMEOUT_MILLISECONDS = 15_000;

describe('the entrance of an app copy', { timeout: TIMEOUT_MILLISECONDS }, () => {
  describe('when a browser opens the start address', () => {
    it('clears only the storage the first time, and opens the app', async () => {
      const { address, port } = await startEntrance('copy-1', (_request, response) => {
        response.end('The app');
      });

      const answer = await fetch(`${address}/api/start-hand-test`, { redirect: 'manual' });

      expect(answer.status).toBe(302);
      expect(answer.headers.get('location')).toBe('/');
      expect(answer.headers.get('clear-site-data')).toBe('"storage"');
      expect(answer.headers.getSetCookie()).toEqual([
        `run-my-day-app-copy-${port}=copy-1; Path=/api/start-hand-test; Max-Age=34560000; HttpOnly; SameSite=Lax`,
      ]);
    });

    it('clears nothing when the browser opened the same version before', async () => {
      const { address, port } = await startEntrance('copy-1', (_request, response) => {
        response.end('The app');
      });

      const answer = await fetch(`${address}/api/start-hand-test`, {
        redirect: 'manual',
        headers: { cookie: `session=1; run-my-day-app-copy-${port}=copy-1` },
      });

      expect(answer.status).toBe(302);
      expect(answer.headers.get('location')).toBe('/');
      expect(answer.headers.get('clear-site-data')).toBeNull();
    });

    it('clears the storage when the browser opened the app copy of an earlier ticket', async () => {
      const { address, port } = await startEntrance('copy-2', (_request, response) => {
        response.end('The app');
      });

      const answer = await fetch(`${address}/api/start-hand-test`, {
        redirect: 'manual',
        headers: { cookie: `run-my-day-app-copy-${port}=copy-1` },
      });

      expect(answer.headers.get('clear-site-data')).toBe('"storage"');
      expect(answer.headers.getSetCookie()[0]).toContain(`run-my-day-app-copy-${port}=copy-2;`);
    });

    it('clears the storage when the browser opened an earlier version of the same app copy', async () => {
      const { address, port } = await startEntrance('copy-1-newcommit', (_request, response) => {
        response.end('The app');
      });

      const answer = await fetch(`${address}/api/start-hand-test`, {
        redirect: 'manual',
        headers: { cookie: `run-my-day-app-copy-${port}=copy-1-oldcommit` },
      });

      expect(answer.headers.get('clear-site-data')).toBe('"storage"');
      expect(answer.headers.getSetCookie()[0]).toContain(
        `run-my-day-app-copy-${port}=copy-1-newcommit;`
      );
    });

    it('clears the storage when the browser opened only an app copy on another port', async () => {
      const { address, port } = await startEntrance('copy-1', (_request, response) => {
        response.end('The app');
      });

      const answer = await fetch(`${address}/api/start-hand-test`, {
        redirect: 'manual',
        headers: { cookie: 'run-my-day-app-copy-1=copy-1' },
      });

      expect(answer.headers.get('clear-site-data')).toBe('"storage"');
      expect(answer.headers.getSetCookie()).toHaveLength(1);
      expect(answer.headers.getSetCookie()[0]).toContain(`run-my-day-app-copy-${port}=copy-1;`);
    });
  });

  describe('when a browser opens any other address', () => {
    it('gives the answer of the app unchanged, and clears nothing', async () => {
      const { address } = await startEntrance('copy-1', (_request, response) => {
        response.setHeader('set-cookie', ['first=1', 'second=2']);
        response.writeHead(404, { 'x-from-app': 'yes' });
        response.end('Not here');
      });

      const answer = await fetch(`${address}/tasks`);

      expect(answer.status).toBe(404);
      expect(answer.headers.get('x-from-app')).toBe('yes');
      expect(answer.headers.getSetCookie()).toEqual(['first=1', 'second=2']);
      expect(answer.headers.get('clear-site-data')).toBeNull();
      expect(await answer.text()).toBe('Not here');
    });

    it('gives the app the same method, address, headers, and body', async () => {
      const { address, port } = await startEntrance('copy-1', async (request, response) => {
        const { method, url, headers } = request;
        const { host, origin } = headers;
        const forwardedFor = headers['x-forwarded-for'];
        const body = await text(request);
        response.end(JSON.stringify({ method, url, host, origin, forwardedFor, body }));
      });

      const answer = await fetch(`${address}/rpc/tasks?page=2`, {
        method: 'POST',
        headers: { origin: 'https://mini.example.ts.net:4243', 'x-forwarded-for': '100.64.0.1' },
        body: 'Buy milk',
      });

      expect(await answer.json()).toEqual({
        method: 'POST',
        url: '/rpc/tasks?page=2',
        host: `localhost:${port}`,
        origin: 'https://mini.example.ts.net:4243',
        forwardedFor: '100.64.0.1',
        body: 'Buy milk',
      });
    });

    it('passes each event on while the stream is open, and tells the app when it closes', async () => {
      const streams: ServerResponse[] = [];
      const { address } = await startEntrance('copy-1', (request, response) => {
        if (request.url !== '/events') {
          response.end();
          return;
        }

        response.writeHead(200, { 'content-type': 'text/event-stream' });
        response.flushHeaders();
        streams.push(response);
      });

      const events = await openEventStream(`${address}/events`);
      const [stream] = streams as [ServerResponse];
      stream.write('data: 1\n\n');
      const first = await events.readNext();
      stream.write('data: 2\n\n');
      const second = await events.readNext();
      const closed = once(stream, 'close');
      await events.close();
      await closed;

      expect(first).toBe('data: 1\n\n');
      expect(second).toBe('data: 2\n\n');
    });

    it('gives an error while the app does not answer yet', async () => {
      const { address } = await startEntranceWithoutApp('copy-1');

      const answer = await fetch(`${address}/api/health`);

      expect(answer.status).toBe(502);
    });
  });
});
