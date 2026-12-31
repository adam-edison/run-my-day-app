export function whenAborted(signal: AbortSignal): Promise<never> {
  return new Promise((_resolve, reject) => {
    const error = new Error('The wait for the server ended');

    if (signal.aborted) {
      reject(error);
    }

    signal.addEventListener('abort', () => reject(error), { once: true });
  });
}
