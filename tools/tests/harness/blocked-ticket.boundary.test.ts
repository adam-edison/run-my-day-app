import { describe, expect, it } from 'vitest';

import { startHarness } from '../../harness/start-harness';
import { createHarness } from '../_fixtures/harness/harness';
import { makeProjectItem } from '../_fixtures/harness/project-items';

describe('starting new tickets', () => {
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
