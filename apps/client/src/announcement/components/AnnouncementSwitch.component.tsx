import { SettingSwitch } from '../../form/components/SettingSwitch.component';
import type { AnnouncementSwitchProps } from '../announcement.domain';

export function AnnouncementSwitch({ words, isOn, ...switchProps }: AnnouncementSwitchProps) {
  return <SettingSwitch {...switchProps} note={isOn ? `"${words}"` : undefined} isOn={isOn} />;
}
