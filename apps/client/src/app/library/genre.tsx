import { TrackGroupScreen } from '../../music-library/components/TrackGroupScreen.screen';
import { BackButton } from '../../navigation/components/BackButton.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';

export default function Genre() {
  return (
    <ScreenLayout title="Genre" isWide hasList>
      <BackButton fallback="/library" />
      <TrackGroupScreen kind="genre" />
    </ScreenLayout>
  );
}
