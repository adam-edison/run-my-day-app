import type { ScanControl } from './music-library-screen.domain';

export function createScanControl(): ScanControl {
  const controller = new AbortController();
  const { signal } = controller;
  const end = new Promise<never>((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason as Error), { once: true });
  });
  end.catch(() => undefined);
  let isStopped = false;

  return {
    signal,
    isStopped: () => isStopped,
    stop() {
      isStopped = true;
      controller.abort();
    },
    giveUp: () => controller.abort(),
    async untilEnd(work) {
      const result = await Promise.race([work, end]);
      signal.throwIfAborted();
      return result;
    },
  };
}
