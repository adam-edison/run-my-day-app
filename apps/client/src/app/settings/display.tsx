import { BackButton } from '../../navigation/components/BackButton.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';
import { DisplayScreen } from '../../theme/components/DisplayScreen.screen';

export default function Display() {
  return (
    <ScreenLayout title="Display">
      <BackButton fallback="/settings" />
      <DisplayScreen />
    </ScreenLayout>
  );
}
