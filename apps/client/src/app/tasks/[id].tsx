import { useLocalSearchParams } from 'expo-router';

import { goBackOr } from '../../navigation/go-back';
import { Breadcrumbs } from '../../navigation/components/Breadcrumbs.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';
import { readTrail } from '../../navigation/trail';
import { TaskEditorScreen } from '../../task/components/TaskEditorScreen.screen';

const routinesRoot = { name: 'Routines', path: '/routines' } as const;

const tasksRoot = { name: 'Tasks', path: '/tasks' } as const;

export default function TaskEditor() {
  const { id, trail } = useLocalSearchParams<{ id: string; trail?: string }>();
  const ancestors = readTrail(trail);
  const root = ancestors.length === 0 ? tasksRoot : routinesRoot;

  return (
    <ScreenLayout title="Edit task" breadcrumbs={<Breadcrumbs root={root} trail={ancestors} />}>
      <TaskEditorScreen key={id} id={id} onDone={() => goBackOr('/tasks')} />
    </ScreenLayout>
  );
}
