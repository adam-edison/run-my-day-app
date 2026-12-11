import { createActor } from 'xstate';

import type { TaskApiInterface, TaskScreenState, TaskScreenStore } from './task-screen.domain';
import { createTaskScreenMachine } from './task-screen.machine';

export function createTaskScreenStore(taskApi: TaskApiInterface): TaskScreenStore {
  const machine = createTaskScreenMachine(taskApi);
  let actor = createActor(machine);
  let subscriberCount = 0;
  let previous = actor.getSnapshot();
  let snapshot: TaskScreenState = { phase: previous.value, ...previous.context };

  return {
    send(event) {
      actor.send(event);
    },
    getSnapshot() {
      const current = actor.getSnapshot();
      if (current !== previous) {
        previous = current;
        snapshot = { phase: current.value, ...current.context };
      }

      return snapshot;
    },
    subscribe(listener) {
      const subscription = actor.subscribe(listener);
      subscriberCount += 1;
      if (subscriberCount === 1) {
        actor.start();
      }

      let subscribed = true;

      function unsubscribe(): void {
        if (!subscribed) {
          return;
        }
        subscribed = false;
        subscription.unsubscribe();
        subscriberCount -= 1;
        if (subscriberCount === 0) {
          actor.stop();
          actor = createActor(machine);
        }
      }

      return unsubscribe;
    },
  };
}
