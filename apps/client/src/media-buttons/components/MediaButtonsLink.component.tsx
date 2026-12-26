import Headphones from 'lucide-react-native/icons/headphones';

import { SettingsLink } from '../../navigation/components/SettingsLink.component';

export function MediaButtonsLink() {
  return <SettingsLink href="/settings/media-buttons" icon={Headphones} name="Media buttons" />;
}
