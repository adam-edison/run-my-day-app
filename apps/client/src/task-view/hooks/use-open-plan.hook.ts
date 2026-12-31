import { router } from 'expo-router';

import type { TaskViews } from '../task-view.domain';

export function useOpenPlan(
  { snapshot, send }: TaskViews,
  onLeave: () => void
): (() => void) | null {
  const { taskViews, chosenViewId } = snapshot.context;
  const chosenView = taskViews.find(view => view.id === chosenViewId);

  if (chosenView === undefined) {
    return null;
  }

  return () => {
    send({ type: 'pageHidden' });
    onLeave();
    router.push({ pathname: '/tasks/views/[id]/plan', params: { id: chosenView.id } });
  };
}
