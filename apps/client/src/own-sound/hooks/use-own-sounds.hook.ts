import { useCallback } from 'react';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import { useDeviceRead } from '../../device-data/hooks/use-device-read.hook';
import type { ListedOwnSound } from '../own-sound.domain';

const changeEvents: DeviceDataEvent[] = ['copyReplaced', 'changeQueued', 'ownSoundChanged'];

export function useOwnSounds(): ListedOwnSound[] | null {
  const { ownSoundApi } = useAppClients();
  const read = useCallback(
    (signal: AbortSignal) => ownSoundApi.listOwnSounds(signal),
    [ownSoundApi]
  );
  return useDeviceRead({ read, changeEvents });
}
