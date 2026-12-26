import { fromCallback } from 'xstate';

import type { ChangeStreamEvent, ChangeStreamInterface } from './change-stream.domain';

export function createChangeWatch(changeStream: ChangeStreamInterface) {
  return fromCallback<ChangeStreamEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const end = watchUntilEnd(changeStream, sendBack, controller.signal);
    void end.then(sendBack);

    return () => controller.abort();
  });
}

async function watchUntilEnd(
  changeStream: ChangeStreamInterface,
  sendBack: (event: ChangeStreamEvent) => void,
  abortSignal: AbortSignal
): Promise<ChangeStreamEvent> {
  try {
    const end = await changeStream.watch(
      signal => sendBack({ type: 'signalReceived', signal }),
      abortSignal
    );
    return { type: end === 'sessionRejected' ? 'sessionRejected' : 'streamEnded' };
  } catch {
    return { type: 'streamEnded' };
  }
}
