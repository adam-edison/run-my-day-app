import { TrackGroupScreen } from '../../music-library/components/TrackGroupScreen.screen';
import { BackButton } from '../../navigation/components/BackButton.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';

export default function Artist() {
  return (
    <ScreenLayout title="Artist" isWide hasList>
      <BackButton fallback="/library" />
      <TrackGroupScreen kind="artist" />
    </ScreenLayout>
  );
}
