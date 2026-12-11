import { type AnyStateMachine, createActor, type EventFromLogic, type SnapshotFrom } from 'xstate';

import { createStoreSnapshot } from './store-snapshot';

export function createMachineStore<Machine extends AnyStateMachine>(machine: Machine) {
  let actor = createActor(machine);
  let subscriberCount = 0;

  const getSnapshot = createStoreSnapshot<
    SnapshotFrom<Machine>['value'],
    SnapshotFrom<Machine>['context']
  >(() => actor.getSnapshot());

  return {
    send(event: EventFromLogic<Machine>) {
      actor.send(event);
    },
    getSnapshot,
    subscribe(listener: () => void) {
      const subscription = actor.subscribe(listener);
      subscriberCount += 1;

      if (subscriberCount === 1) {
        actor.start();
      }

      let subscribed = true;

      return () => {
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
      };
    },
  };
}
