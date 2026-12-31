import { AnnouncementsScreen } from '../../announcement/components/AnnouncementsScreen.screen';
import { BackButton } from '../../navigation/components/BackButton.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';

export default function Announcements() {
  return (
    <ScreenLayout title="Announcements">
      <BackButton fallback="/settings" />
      <AnnouncementsScreen />
    </ScreenLayout>
  );
}
