import { router, useLocalSearchParams } from 'expo-router';

import { BlockEditorScreen } from '../../../../block/components/BlockEditorScreen.screen';
import { Breadcrumbs } from '../../../../navigation/components/Breadcrumbs.component';
import { ScreenLayout } from '../../../../navigation/components/ScreenLayout.component';
import { useGoBack } from '../../../../navigation/hooks/use-go-back.hook';
import { blocksRoot } from '../../../../navigation/trail';

export default function BlockEditor() {
  const goBack = useGoBack();
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Edit block" breadcrumbs={<Breadcrumbs root={blocksRoot} trail={[]} />}>
      <BlockEditorScreen
        id={id}
        onDone={() => goBack('/blocks')}
        onOpenAnnouncements={() =>
          router.push({ pathname: '/blocks/[id]/announcements', params: { id } })
        }
      />
    </ScreenLayout>
  );
}
