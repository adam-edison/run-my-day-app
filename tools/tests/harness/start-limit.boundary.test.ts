import { describe, expect, it } from 'vitest';

import { startHarness } from '../../harness/start-harness';
import { checkStreams } from '../../harness/stream-check';
import { createHarness } from '../_fixtures/harness/harness';
import { makeBuildOrder, makeProjectItem } from '../_fixtures/harness/project-items';

describe('starting new tickets', () => {
  describe('when three streams are free and at most two tickets start in ten minutes', () => {
    it('starts two now, and the third in a check after the ten minutes', async () => {
      const tickets = { 38: 'Scan folders', 267: 'Show tasks', 399: 'Keep a run' };
      const created = await createHarness(makeBuildOrder(tickets), { macMini: 0, macBookPro: 3 });
      const harness = { ...created, startLimit: { tickets: 2, minutes: 10 } };
      const laterHarness = { ...created, startLimit: { tickets: 2, minutes: 0 } };

      const startText = await startHarness(harness);
      const earlyLines = await checkStreams(harness);
      const laterLines = await checkStreams(laterHarness);

      expect(startText).toContain('Stream 1 on the MacBook Pro: started #38 Scan folders');
      expect(startText).toContain('Stream 2 on the MacBook Pro: started #267 Show tasks');
      expect(startText).toContain('Stream 3 on the MacBook Pro: free');
      expect(startText).toContain('Nothing more picked. At most 2 tickets start in 10 minutes');
      expect(earlyLines).toEqual([]);
      expect(laterLines).toEqual(['Stream 3 on the MacBook Pro: started #399 Keep a run']);
    });
  });

  describe('when the first ticket waits for another open ticket', () => {
    it('leaves it, and starts the next one', async () => {
      const area = { status: 'Todo', milestone: '3. Alpha 0' };
      const blocked = { number: 796, title: 'Show routines', labels: ['area: routines'] };
      const ready = { number: 64, title: 'Sort a view', labels: ['area: views'] };
      const buildOrder = [
        makeProjectItem({ ...area, ...blocked, openBlockers: 1 }),
        makeProjectItem({ ...area, ...ready }),
      ];
      const harness = await createHarness(buildOrder, { macMini: 0, macBookPro: 2 });

      const startText = await startHarness(harness);

      expect(startText).toContain('Stream 1 on the MacBook Pro: started #64 Sort a view');
      expect(startText).toContain('Waiting for another ticket: #796.');
    });
  });
});
