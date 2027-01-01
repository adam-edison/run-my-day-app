import { router, useLocalSearchParams } from 'expo-router';

import { useGoBack } from '../../../navigation/hooks/use-go-back.hook';
import { Breadcrumbs } from '../../../navigation/components/Breadcrumbs.component';
import { ScreenLayout } from '../../../navigation/components/ScreenLayout.component';
import { readTrail, routinesRoot, tasksRoot } from '../../../navigation/trail';
import { HighlightedStepContext } from '../../../task/context/highlighted-step.context';
import { TaskEditorScreen } from '../../../task/components/TaskEditorScreen.screen';

export default function TaskEditor() {
  const goBack = useGoBack();
  const { id, trail, step } = useLocalSearchParams<{
    id: string;
    trail?: string;
    step?: string;
  }>();
  const ancestors = readTrail(trail);
  const root = ancestors.length === 0 ? tasksRoot : routinesRoot;
  const highlightedStep = Array.isArray(step) ? (step[0] ?? null) : (step ?? null);

  return (
    <ScreenLayout title="Edit task" breadcrumbs={<Breadcrumbs root={root} trail={ancestors} />}>
      <HighlightedStepContext value={highlightedStep}>
        <TaskEditorScreen
          onDone={() => goBack('/tasks')}
          onOpenItem={key =>
            router.push({ pathname: '/tasks/[id]/steps/[step]', params: { id, step: key } })
          }
          onOpenNotes={() => router.push({ pathname: '/tasks/[id]/notes', params: { id } })}
          onOpenSettings={() => router.push({ pathname: '/tasks/[id]/settings', params: { id } })}
        />
      </HighlightedStepContext>
    </ScreenLayout>
  );
}
