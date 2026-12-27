import { type EventObject, fromCallback } from 'xstate';

export function fromAttempt<Event extends EventObject, Input>(
  attempt: (input: Input, signal: AbortSignal) => Promise<Event>
) {
  return fromCallback<Event, Input>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attempt(input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}
