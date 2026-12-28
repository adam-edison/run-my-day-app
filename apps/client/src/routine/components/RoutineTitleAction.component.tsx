import { RunTitleAction } from '../../routine-run/components/RunTitleAction.component';
import { RunTitleButton } from '../../routine-run/components/RunTitleButton.component';
import type { RoutineTitleActionProps } from '../routine.domain';

export function RoutineTitleAction({
  id,
  isArchived,
  canEdit,
  saveStatus,
  isSettled,
  onRestore,
}: RoutineTitleActionProps) {
  if (isArchived) {
    return <RunTitleButton action="restore" isBusy={false} canPress onPress={onRestore} />;
  }

  return (
    <RunTitleAction
      source={{ type: 'routine', id }}
      canStart={canEdit}
      saveStatus={saveStatus}
      isSettled={isSettled}
    />
  );
}
