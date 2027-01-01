import { toFreeTimeText } from '@run-my-day/core/announcement';

import { useAppClients } from '../../app.context';
import { useAnnouncementSettings } from '../hooks/use-announcement-settings.hook';
import { AnnouncementSwitch } from './AnnouncementSwitch.component';

export function FreeTimeSwitch() {
  const { announcementSettingsApi } = useAppClients();
  const settings = useAnnouncementSettings();

  if (settings === null) {
    return null;
  }

  return (
    <AnnouncementSwitch
      label="When free time starts"
      words={toFreeTimeText('08:00', 'Work')}
      isOn={settings.announcesFreeTime}
      isDisabled={false}
      onChange={announcesFreeTime =>
        void announcementSettingsApi.saveSettings({ announcesFreeTime })
      }
    />
  );
}
