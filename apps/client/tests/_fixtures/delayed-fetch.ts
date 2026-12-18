const ANSWER_DELAY_MILLISECONDS = 100;

export function answerAfterDelay(
  _input: string | URL | Request,
  init?: RequestInit
): Promise<Response> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(new Response('ok')), ANSWER_DELAY_MILLISECONDS);
    init?.signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(init.signal?.reason);
    });
  });
}
