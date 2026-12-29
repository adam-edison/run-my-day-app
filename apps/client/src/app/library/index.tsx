import { LibraryScreen } from '../../music-library/components/LibraryScreen.screen';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';

export default function Library() {
  return (
    <ScreenLayout title="Library" isWide hasList>
      <LibraryScreen />
    </ScreenLayout>
  );
}
