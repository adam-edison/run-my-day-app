import { router, useLocalSearchParams } from 'expo-router';

import { useGoBack } from '../../../../navigation/hooks/use-go-back.hook';
import { Breadcrumbs } from '../../../../navigation/components/Breadcrumbs.component';
import { ScreenLayout } from '../../../../navigation/components/ScreenLayout.component';
import { TrailContext } from '../../../../navigation/trail.context';
import { readTrail, routinesRoot } from '../../../../navigation/trail';
import { RoutineEditorScreen } from '../../../../routine/components/RoutineEditorScreen.screen';

export default function RoutineEditor() {
  const goBack = useGoBack();
  const { id, trail } = useLocalSearchParams<{ id: string; trail?: string }>();
  const ancestors = readTrail(trail);

  return (
    <ScreenLayout
      title="Edit routine"
      breadcrumbs={<Breadcrumbs root={routinesRoot} trail={ancestors} />}
    >
      <TrailContext value={[...ancestors, id]}>
        <RoutineEditorScreen
          id={id}
          onDone={() => goBack('/routines')}
          onOpenSettings={() =>
            router.push({ pathname: '/routines/[id]/settings', params: { id } })
          }
          onOpenMusic={() => router.push({ pathname: '/routines/[id]/music', params: { id } })}
        />
      </TrailContext>
    </ScreenLayout>
  );
}
