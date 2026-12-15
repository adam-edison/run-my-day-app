import { describe, expect, it, vi } from 'vitest';

import { startUpdateChecks } from '../../_fixtures/app-update/service-worker-update-checks';

describe('startServiceWorkerUpdateChecks', () => {
  describe('with the 60 second check interval', () => {
    it('does not check at 59999 milliseconds', () => {
      const requestedUrls = startUpdateChecks();

      vi.advanceTimersByTime(59_999);

      expect(requestedUrls).toEqual([]);
    });

    it('checks sw.js at 60000 milliseconds', () => {
      const requestedUrls = startUpdateChecks();

      vi.advanceTimersByTime(60_000);

      expect(requestedUrls).toEqual(['/sw.js']);
    });

    it('checks sw.js once at 60001 milliseconds', () => {
      const requestedUrls = startUpdateChecks();

      vi.advanceTimersByTime(60_001);

      expect(requestedUrls).toEqual(['/sw.js']);
    });
  });

  describe('when the window gets focus', () => {
    it('checks sw.js', () => {
      const requestedUrls = startUpdateChecks();

      window.dispatchEvent(new Event('focus'));

      expect(requestedUrls).toEqual(['/sw.js']);
    });
  });

  describe('while offline', () => {
    it('does not check sw.js after a focus and a minute', () => {
      const requestedUrls = startUpdateChecks();
      vi.stubGlobal('navigator', { onLine: false });

      window.dispatchEvent(new Event('focus'));
      vi.advanceTimersByTime(60_000);

      expect(requestedUrls).toEqual([]);
    });
  });
});
