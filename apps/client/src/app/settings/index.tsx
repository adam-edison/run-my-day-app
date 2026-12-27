import { BackButton } from '../../navigation/components/BackButton.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';
import { SettingsScreen } from '../../navigation/components/SettingsScreen.screen';

export default function Settings() {
  return (
    <ScreenLayout title="Settings">
      <BackButton />
      <SettingsScreen />
    </ScreenLayout>
  );
}
