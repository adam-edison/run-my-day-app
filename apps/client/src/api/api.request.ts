import type { ApiRequest } from './api.domain';

const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

export async function sendApiRequest<Result>(
  signal: AbortSignal,
  send: ApiRequest<Result>
): Promise<Result> {
  const controller = new AbortController();
  function abort(): void {
    controller.abort();
  }
  const timeout = setTimeout(abort, REQUEST_TIMEOUT_MILLISECONDS);
  signal.addEventListener('abort', abort, { once: true });

  try {
    if (signal.aborted) {
      throw new Error('Request aborted');
    }

    const aborted = new Promise<never>((_resolve, reject) => {
      controller.signal.addEventListener('abort', () => reject(new Error('Request aborted')), {
        once: true,
      });
    });

    return await Promise.race([aborted, send(controller.signal)]);
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', abort);
  }
}
