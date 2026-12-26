import { MediaButtonsScreen } from '../../media-buttons/components/MediaButtonsScreen.screen';
import { BackButton } from '../../navigation/components/BackButton.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';

export default function MediaButtons() {
  return (
    <ScreenLayout title="Media buttons" hasList>
      <BackButton fallback="/settings" />
      <MediaButtonsScreen />
    </ScreenLayout>
  );
}
