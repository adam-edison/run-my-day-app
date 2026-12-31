import { useCallback, useMemo } from 'react';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import { useDeviceRead } from '../../device-data/hooks/use-device-read.hook';
import type { DefaultSoundChoice } from '../default-sound.domain';

const changeEvents: DeviceDataEvent[] = ['copyReplaced', 'changeQueued', 'ownSoundChanged'];

export function useDefaultSound(): DefaultSoundChoice | null {
  const { defaultSoundApi } = useAppClients();
  const read = useCallback(() => defaultSoundApi.readChoice(), [defaultSoundApi]);
  const choice = useDeviceRead({ read, changeEvents });
  const text = JSON.stringify(choice);
  return useMemo<DefaultSoundChoice | null>(() => JSON.parse(text), [text]);
}
