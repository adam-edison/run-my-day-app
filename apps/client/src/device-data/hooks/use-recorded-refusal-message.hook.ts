import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { RefusalRead } from '../device-data.domain';
import { toRecordedRefusalMessage } from '../device-data.messages';

export function useRecordedRefusalMessage(
  itemId: string,
  reasons: Readonly<Record<string, string>>
): string | null {
  const { deviceData } = useAppClients();
  const [refusal, setRefusal] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const read = { deviceData, itemId, signal: controller.signal };
    void showRefusal(read, setRefusal);
    const stop = deviceData.subscribe(() => void showRefusal(read, setRefusal));

    return () => {
      controller.abort();
      stop();
    };
  }, [deviceData, itemId]);

  return toRecordedRefusalMessage(refusal, reasons);
}

async function showRefusal(
  { deviceData, itemId, signal }: RefusalRead,
  setRefusal: (refusal: string | null) => void
): Promise<void> {
  const { outbox } = await deviceData.whenOpen();
  const refusal = outbox.readRefusal(itemId);

  if (!signal.aborted) {
    setRefusal(refusal);
  }
}
