import { AsyncIteratorClass, EventPublisher } from '@orpc/server';
import { ALIVE_SIGNAL_MILLISECONDS, type ChangeSignal } from '@run-my-day/core/contract';

import type {
  ChangeNotice,
  ChangeNoticeClientInterface,
  ChangeWatch,
  UserChange,
} from './device-sync.domain';

export class ChangeNoticeClient implements ChangeNoticeClientInterface {
  private readonly changes = new EventPublisher<Record<string, ChangeNotice>>();

  publish({ userId, area, clientId }: UserChange): void {
    this.changes.publish(userId, { area, clientId });
  }

  watch({ userId, clientId }: ChangeWatch): AsyncIteratorObject<ChangeSignal, unknown, void> {
    const own = new EventPublisher<{ signal: ChangeSignal }>();
    const signals = own.subscribe('signal');
    const stopChanges = this.changes.subscribe(userId, notice => {
      if (clientId === '' || notice.clientId !== clientId) {
        own.publish('signal', { type: 'changed', area: notice.area });
      }
    });
    const aliveTimer = setInterval(
      () => own.publish('signal', { type: 'alive' }),
      ALIVE_SIGNAL_MILLISECONDS
    );
    own.publish('signal', { type: 'alive' });

    return new AsyncIteratorClass(
      () => signals.next(),
      async () => {
        clearInterval(aliveTimer);
        stopChanges();
        await signals.return(undefined);
      }
    );
  }
}
