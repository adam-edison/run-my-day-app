import { request } from 'node:http';

import { describe, expect, it } from 'vitest';

import {
  findHandTest,
  markCase,
  openPage,
  publishText,
  requireHandTest,
  sendToPage,
  startWithTicketBranch,
  TWO_CASES,
} from '../_fixtures/harness/hand-tests';

const PNG = Buffer.from('89504e470d0a1a0a00', 'hex');

describe('the hand test page server', () => {
  describe('when another website sends a result', () => {
    it('refuses it, and saves nothing', async () => {
      const { harness } = await startWithTicketBranch();
      await publishText(harness, TWO_CASES);
      const address = await openPage(harness);
      const key = requireHandTest(harness).cases[0]?.key;

      const { status } = await sendToPage(address, `/api/tests/38/cases/${key}`, {
        method: 'PUT',
        body: '{"result":"passed","notes":""}',
        origin: 'https://example.com',
      });

      expect(status).toBe(403);
      expect(requireHandTest(harness).cases[0]?.entry.result).toBeNull();
    });
  });

  describe('when a request names another address', () => {
    it('refuses to show the hand test', async () => {
      const { harness } = await startWithTicketBranch();
      await publishText(harness, TWO_CASES);
      const address = await openPage(harness);

      const status = await new Promise(resolve => {
        const headers = { host: 'example.com' };
        const sent = request(`${address}/api/tests/38`, { headers }, answer => {
          answer.resume();
          resolve(answer.statusCode);
        });
        sent.end();
      });

      expect(status).toBe(403);
    });
  });

  describe('when the file is not a picture', () => {
    it('refuses it, and keeps no screenshot', async () => {
      const { harness } = await startWithTicketBranch();
      await publishText(harness, TWO_CASES);
      const address = await openPage(harness);
      const key = requireHandTest(harness).cases[0]?.key;

      const { status, answer } = await sendToPage(
        address,
        `/api/tests/38/cases/${key}/screenshots`,
        { method: 'POST', body: '<script>alert(1)</script>' }
      );

      expect(status).toBe(415);
      expect(answer.message).toBe('That file is not a PNG, JPEG, or WebP picture.');
      expect(requireHandTest(harness).cases[0]?.entry.screenshots).toEqual([]);
    });
  });

  describe('when a picture address leaves the folder of the screenshots', () => {
    it('finds nothing there', async () => {
      const { harness } = await startWithTicketBranch();
      const address = await openPage(harness);

      const answer = await fetch(`${address}/screenshots/..%2F..%2Fprogress.sqlite`);

      expect(answer.status).toBe(404);
    });
  });

  describe('when the page starts again', () => {
    it('still has the results, the notes, and the screenshots', async () => {
      const { harness } = await startWithTicketBranch();
      await publishText(harness, TWO_CASES);
      const firstAddress = await openPage(harness);
      const handTest = requireHandTest(harness);
      await markCase(firstAddress, handTest, { number: 1, result: 'failed', notes: 'Too slow' });
      const picturesPath = `/api/tests/38/cases/${handTest.cases[0]?.key}/screenshots`;
      const picture = { method: 'POST', body: PNG };
      const { answer } = await sendToPage(firstAddress, picturesPath, picture);

      const secondAddress = await openPage(harness);

      const shown = await fetch(`${secondAddress}/screenshots/${String(answer.fileName)}`);
      expect(findHandTest(harness)?.cases[0]?.entry).toEqual({
        result: 'failed',
        notes: 'Too slow',
        screenshots: [answer.fileName],
        isSent: false,
        passedAt: null,
      });
      expect(shown.headers.get('content-type')).toBe('image/png');
      expect(Buffer.from(await shown.arrayBuffer())).toEqual(PNG);
    });
  });
});
