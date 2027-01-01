import { useLocalSearchParams } from 'expo-router';

import { BlockAnnouncementsScreen } from '../../../../block/components/BlockAnnouncementsScreen.screen';
import { ScreenLayout } from '../../../../navigation/components/ScreenLayout.component';
import { useGoBack } from '../../../../navigation/hooks/use-go-back.hook';

export default function BlockAnnouncements() {
  const goBack = useGoBack();
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Announcements">
      <BlockAnnouncementsScreen
        onBack={() => goBack({ pathname: '/blocks/[id]', params: { id } })}
      />
    </ScreenLayout>
  );
}
