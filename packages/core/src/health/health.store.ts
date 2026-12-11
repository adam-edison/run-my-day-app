import { createActor, type Subscription } from 'xstate';

import { createStoreSnapshot } from '../store/store-snapshot';
import type { HealthApiInterface, HealthStore } from './health.domain';
import { createHealthMachine } from './health.machine';

export function createHealthStore(healthApi: HealthApiInterface): HealthStore {
  const machine = createHealthMachine(healthApi);
  const store = new HealthActorStore(machine);

  return {
    getSnapshot: store.getSnapshot,
    subscribe: store.subscribe.bind(store),
  };
}

class HealthActorStore implements HealthStore {
  readonly getSnapshot: HealthStore['getSnapshot'];

  private readonly machine: ReturnType<typeof createHealthMachine>;
  private readonly subscriptions = new Set<Subscription>();
  private actor;

  constructor(machine: ReturnType<typeof createHealthMachine>) {
    this.machine = machine;
    this.actor = createActor(machine);
    this.getSnapshot = createStoreSnapshot(() => this.actor.getSnapshot());
  }

  subscribe(listener: () => void): () => void {
    const subscription = this.actor.subscribe(listener);
    this.subscriptions.add(subscription);

    if (this.subscriptions.size === 1) {
      this.actor.start();
    }

    return this.unsubscribe.bind(this, subscription);
  }

  private unsubscribe(subscription: Subscription): void {
    const subscribed = this.subscriptions.delete(subscription);
    if (!subscribed) {
      return;
    }

    subscription.unsubscribe();

    if (this.subscriptions.size === 0) {
      this.actor.stop();
      this.actor = createActor(this.machine);
    }
  }
}
