import { useEffect } from 'react';

import { useAppClients } from '../../app.context';
import type { RefusalRead } from '../device-data.domain';

export function useRecordedRefusal(
  itemId: string,
  isOpen: boolean,
  onRefusal: (refusal: string) => void
): void {
  const { deviceData } = useAppClients();

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const controller = new AbortController();
    const read = { deviceData, itemId, signal: controller.signal, onRefusal };
    void sendLatestRefusal(read);
    const stop = deviceData.subscribe(event => {
      if (event === 'refusalRecorded' || event === 'changeSent') {
        void sendLatestRefusal(read);
      }
    });

    return () => {
      controller.abort();
      stop();
    };
  }, [deviceData, itemId, isOpen, onRefusal]);
}

async function sendLatestRefusal({
  deviceData,
  itemId,
  signal,
  onRefusal,
}: RefusalRead): Promise<void> {
  const { outbox } = await deviceData.whenOpen();
  const refusals = outbox.readRefusals(itemId);
  const latest = refusals.at(-1);

  if (latest !== undefined && !signal.aborted) {
    onRefusal(latest);

    if (latest === 'undoOutdated') {
      outbox.forgetDroppedUndos(itemId);
    }
  }
}
