import type { ScanControl } from './music-library-screen.domain';

export function createScanControl(): ScanControl {
  const controller = new AbortController();
  const { signal } = controller;
  const end = new Promise<never>((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason as Error), { once: true });
  });
  end.catch(() => undefined);
  let isStopped = false;
  let isClosed = false;

  return {
    signal,
    isStopped: () => isStopped,
    isClosed: () => isClosed,
    stop() {
      isStopped = true;
      controller.abort();
    },
    giveUp: () => controller.abort(),
    close() {
      isClosed = true;
      controller.abort();
    },
    async untilEnd(work) {
      const result = await Promise.race([work, end]);
      signal.throwIfAborted();
      return result;
    },
  };
}
