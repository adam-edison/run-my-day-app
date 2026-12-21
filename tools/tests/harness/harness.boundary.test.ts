import { describe, expect, it } from 'vitest';

import { freeStreamByNumber, listStreams, pickTicketForFreeStream } from '../../harness/harness';
import { createHarness, printJson } from '../_fixtures/harness/harness';

const TWO_ALPHA_ZERO_TICKETS = {
  items: [
    {
      content: { number: 38, title: 'Scan music folders', type: 'Issue' },
      status: 'In Progress',
      milestone: { title: '3. Alpha 0' },
      labels: ['area: music'],
    },
    {
      content: { number: 267, title: 'Show the same task details', type: 'Issue' },
      status: 'Todo',
      milestone: { title: '3. Alpha 0' },
      labels: ['area: tasks list'],
    },
  ],
};

describe('the harness commands', () => {
  describe('when two tickets fit and a third pick follows', () => {
    it('gives one ticket to each of two streams, then picks nothing', async () => {
      const harness = await createHarness(printJson(TWO_ALPHA_ZERO_TICKETS));

      const firstPick = await pickTicketForFreeStream(harness);
      const secondPick = await pickTicketForFreeStream(harness);
      const thirdPick = await pickTicketForFreeStream(harness);

      expect(firstPick).toBe('Stream 1 takes #38 Scan music folders');
      expect(secondPick).toBe('Stream 2 takes #267 Show the same task details');
      expect(thirdPick).toBe(
        'Nothing picked. Nothing in "3. Alpha 0" fits. ' +
          'The next milestone starts only when every ticket in "3. Alpha 0" is closed. ' +
          'Held by a stream: #38, #267.'
      );
    });
  });

  describe('when two picks run at the same time', () => {
    it('gives each pick its own stream and ticket', async () => {
      const harness = await createHarness(printJson(TWO_ALPHA_ZERO_TICKETS));

      const picks = await Promise.all([
        pickTicketForFreeStream(harness),
        pickTicketForFreeStream(harness),
      ]);

      expect(picks).toEqual([
        'Stream 1 takes #38 Scan music folders',
        'Stream 2 takes #267 Show the same task details',
      ]);
    });
  });

  describe('when a stream holds a ticket', () => {
    it('lists it in the status', async () => {
      const harness = await createHarness(printJson(TWO_ALPHA_ZERO_TICKETS));
      await pickTicketForFreeStream(harness);

      const status = listStreams(harness);

      expect(status).toBe(
        'Stream 1: #38 Scan music folders\nStream 2: free\nStream 3: free\nStream 4: free'
      );
    });
  });

  describe('when a stream is freed', () => {
    it('says which ticket it held, and the next pick goes to it', async () => {
      const harness = await createHarness(printJson(TWO_ALPHA_ZERO_TICKETS));
      await pickTicketForFreeStream(harness);
      await pickTicketForFreeStream(harness);

      const freed = freeStreamByNumber(harness, '1');
      const nextPick = await pickTicketForFreeStream(harness);

      expect(freed).toBe('Stream 1 is free. It held #38.');
      expect(nextPick).toBe('Stream 1 takes #38 Scan music folders');
    });
  });

  describe('when a stream that holds no ticket is freed', () => {
    it('says that it held no ticket', async () => {
      const harness = await createHarness(printJson(TWO_ALPHA_ZERO_TICKETS));

      const freed = freeStreamByNumber(harness, '3');

      expect(freed).toBe('Stream 3 is free. It held no ticket.');
    });
  });

  describe('when the stream to free is not 1 to 4', () => {
    it('refuses it', async () => {
      const harness = await createHarness(printJson(TWO_ALPHA_ZERO_TICKETS));

      expect(() => freeStreamByNumber(harness, '7')).toThrow(
        'Name a stream to free: 1, 2, 3, or 4.'
      );
    });
  });
});
