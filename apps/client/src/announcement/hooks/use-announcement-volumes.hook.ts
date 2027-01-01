import type { AnnouncementVolumes } from '@run-my-day/core/announcement';
import { useCallback } from 'react';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import { useDeviceRead } from '../../device-data/hooks/use-device-read.hook';

const changeEvents: DeviceDataEvent[] = ['volumeChanged'];

export function useAnnouncementVolumes(): AnnouncementVolumes | null {
  const { announcementVolumeApi } = useAppClients();
  const read = useCallback(() => announcementVolumeApi.readVolumes(), [announcementVolumeApi]);
  return useDeviceRead({ read, changeEvents });
}
