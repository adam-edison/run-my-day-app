import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { DeviceReadInput } from '../device-data.domain';
import { useSignedInUserId } from './use-signed-in-user-id.hook';

export function useDeviceRead<Value>({
  read,
  changeEvents,
  isShown = true,
}: DeviceReadInput<Value>): Value | null {
  const { deviceData } = useAppClients();
  const userId = useSignedInUserId();
  const [value, setValue] = useState<Value | null>(null);

  useEffect(() => {
    if (!isShown || userId === null) {
      return;
    }

    const controller = new AbortController();
    const readAgain = createReader(read, controller.signal, newest => setValue(() => newest));
    const stopListening = deviceData.subscribe((event, changedTaskId) => {
      if (changeEvents.includes(event)) {
        void readAgain(changedTaskId);
      }
    });
    void readAgain();

    return () => {
      controller.abort();
      stopListening();
      setValue(null);
    };
  }, [isShown, userId, read, changeEvents, deviceData]);

  return value;
}

function createReader<Value>(
  read: DeviceReadInput<Value>['read'],
  signal: AbortSignal,
  onRead: (value: Value) => void
): (changedTaskId?: string) => Promise<void> {
  let latestRead = 0;

  return async changedTaskId => {
    latestRead += 1;
    const thisRead = latestRead;

    try {
      const value = await read(signal, changedTaskId);

      if (!signal.aborted && thisRead === latestRead) {
        onRead(value);
      }
    } catch {
      return;
    }
  };
}
