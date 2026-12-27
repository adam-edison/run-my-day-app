import Sun from 'lucide-react-native/icons/sun';

import { SettingsLink } from '../../navigation/components/SettingsLink.component';
import type { SettingsGroupProps } from '../../navigation/navigation.domain';
import { useThemeChoice } from '../hooks/use-theme-choice.hook';
import { themeLabels } from '../theme.messages';

export function DisplayLink({ index }: SettingsGroupProps) {
  const { choice } = useThemeChoice();

  return (
    <SettingsLink
      index={index}
      href="/settings/display"
      icon={Sun}
      name="Display"
      value={themeLabels[choice]}
    />
  );
}
