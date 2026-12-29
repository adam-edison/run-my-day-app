import type { OutboxEntry, OutboxInterface } from '@run-my-day/core/sync';

import type { DeviceDataInterface } from '../device-data.domain';

export class SyncOutboxClient implements OutboxInterface {
  private readonly deviceData: DeviceDataInterface;

  constructor(deviceData: DeviceDataInterface) {
    this.deviceData = deviceData;
  }

  async readQueuedEntries(): Promise<OutboxEntry[]> {
    const { outbox } = await this.deviceData.whenOpen();
    return outbox.readQueuedEntries();
  }

  async removeEntry(entry: OutboxEntry): Promise<void> {
    const { outbox } = await this.deviceData.whenOpen();
    outbox.removeEntry(entry);

    if (entry.change.type !== 'saveRunningDevice') {
      this.deviceData.notify('changeSent');
    }
  }

  async refuseEntry(entry: OutboxEntry, rejection: string): Promise<void> {
    const { outbox } = await this.deviceData.whenOpen();
    outbox.refuseEntry(entry, rejection);
    this.deviceData.notify('refusalRecorded');
  }
}
