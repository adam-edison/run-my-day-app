import type { AnnouncementSettings } from '@run-my-day/core/announcement';
import { useCallback } from 'react';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import { useDeviceRead } from '../../device-data/hooks/use-device-read.hook';

const changeEvents: DeviceDataEvent[] = ['copyReplaced', 'changeQueued'];

export function useAnnouncementSettings(): AnnouncementSettings | null {
  const { announcementSettingsApi } = useAppClients();
  const read = useCallback(() => announcementSettingsApi.readSettings(), [announcementSettingsApi]);
  return useDeviceRead({ read, changeEvents });
}
