import Volume2 from 'lucide-react-native/icons/volume-2';

import { SettingsLink } from '../../navigation/components/SettingsLink.component';
import type { SettingsGroupProps } from '../../navigation/navigation.domain';
import { toVoiceText } from '../announcement.messages';
import { useSpeechPreparation } from '../hooks/use-speech-preparation.hook';

export function AnnouncementsLink({ index }: SettingsGroupProps) {
  const { state } = useSpeechPreparation();

  return (
    <SettingsLink
      index={index}
      href="/settings/announcements"
      icon={Volume2}
      name="Announcements"
      value={toVoiceText(state)}
    />
  );
}
