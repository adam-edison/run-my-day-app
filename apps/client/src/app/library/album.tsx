import { TrackGroupScreen } from '../../music-library/components/TrackGroupScreen.screen';
import { BackButton } from '../../navigation/components/BackButton.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';

export default function Album() {
  return (
    <ScreenLayout title="Album" isWide hasList>
      <BackButton fallback="/library" />
      <TrackGroupScreen kind="album" />
    </ScreenLayout>
  );
}
