import { ChangedTracksScreen } from '../../music-library/components/ChangedTracksScreen.screen';
import { BackButton } from '../../navigation/components/BackButton.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';

export default function ChangedTracks() {
  return (
    <ScreenLayout title="Changed playlist tracks" hasList>
      <BackButton fallback="/settings/music-library" />
      <ChangedTracksScreen />
    </ScreenLayout>
  );
}
