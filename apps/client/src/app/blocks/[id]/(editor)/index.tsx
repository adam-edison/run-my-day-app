import { router, useLocalSearchParams } from 'expo-router';

import { BlockEditorScreen } from '../../../../block/components/BlockEditorScreen.screen';
import { Breadcrumbs } from '../../../../navigation/components/Breadcrumbs.component';
import { ScreenLayout } from '../../../../navigation/components/ScreenLayout.component';
import { goBackOr } from '../../../../navigation/go-back';
import { blocksRoot } from '../../../../navigation/trail';

export default function BlockEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Edit block" breadcrumbs={<Breadcrumbs root={blocksRoot} trail={[]} />}>
      <BlockEditorScreen
        id={id}
        onDone={() => goBackOr('/blocks')}
        onOpenAnnouncements={() =>
          router.push({ pathname: '/blocks/[id]/announcements', params: { id } })
        }
        onOpenPlan={() => router.push({ pathname: '/blocks/[id]/plan', params: { id } })}
      />
    </ScreenLayout>
  );
}
