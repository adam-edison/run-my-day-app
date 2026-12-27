import { useRoutineStart } from '../hooks/use-routine-start.hook';
import type { RoutineTitleActionProps } from '../routine.domain';
import { RoutineTitleButton } from './RoutineTitleButton.component';

const goingActions = { running: 'open', paused: 'resume' } as const;

export function RoutineTitleAction({
  id,
  isArchived,
  canEdit,
  saveStatus,
  isSettled,
  onRestore,
}: RoutineTitleActionProps) {
  const { runPhase, isWaiting, canStart, start, open } = useRoutineStart({
    id,
    saveStatus,
    isSettled,
  });

  if (isArchived) {
    return <RoutineTitleButton action="restore" isBusy={false} canPress onPress={onRestore} />;
  }

  if (runPhase !== 'none') {
    return (
      <RoutineTitleButton action={goingActions[runPhase]} isBusy={false} canPress onPress={open} />
    );
  }

  return (
    <RoutineTitleButton
      action="start"
      isBusy={isWaiting}
      canPress={canEdit && canStart}
      onPress={start}
    />
  );
}
