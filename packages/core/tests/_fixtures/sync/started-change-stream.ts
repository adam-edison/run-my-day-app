import { onTestFinished } from 'vitest';
import { createActor } from 'xstate';

import type { ChangedArea, ChangeSignal } from '../../../src/contract/device-sync.domain';
import type { ChangeStreamInterface, WatchEnd } from '../../../src/sync/change-stream.domain';
import { createChangeStreamMachine } from '../../../src/sync/change-stream.machine';

interface ConnectionFake {
  receive(signal: ChangeSignal): void;
  end(reason: WatchEnd): void;
  fail(): void;
  isClosed(): boolean;
}

export function startChangeStream() {
  const connections: ConnectionFake[] = [];
  const notices: ChangedArea[] = [];
  const changeStream: ChangeStreamInterface = {
    watch(onSignal, signal) {
      return new Promise((resolve, reject) => {
        connections.push({
          receive: onSignal,
          end: resolve,
          fail: () => reject(new Error('The server cannot be reached')),
          isClosed: () => signal.aborted,
        });
      });
    },
  };
  const actor = startWatching(changeStream, area => notices.push(area));
  return { actor, connections, notices };
}

export function startWatching(
  changeStream: ChangeStreamInterface,
  noticeChange: (area: ChangedArea) => void
) {
  const actor = createActor(createChangeStreamMachine(changeStream, { noticeChange }));
  actor.start();
  onTestFinished(() => {
    actor.stop();
  });
  return actor;
}
