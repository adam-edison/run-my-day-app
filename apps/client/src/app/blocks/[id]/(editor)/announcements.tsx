import { useLocalSearchParams } from 'expo-router';

import { BlockAnnouncementsScreen } from '../../../../block/components/BlockAnnouncementsScreen.screen';
import { ScreenLayout } from '../../../../navigation/components/ScreenLayout.component';
import { goBackOr } from '../../../../navigation/go-back';

export default function BlockAnnouncements() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Announcements">
      <BlockAnnouncementsScreen
        onBack={() => goBackOr({ pathname: '/blocks/[id]', params: { id } })}
      />
    </ScreenLayout>
  );
}
