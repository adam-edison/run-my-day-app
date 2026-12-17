import Plus from 'lucide-react-native/icons/plus';
import { useState } from 'react';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { QuickAddBox } from '../../form/components/QuickAddBox.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { QuickAddFormProps } from '../quick-add.domain';
import { QUICK_ADD_TASK_TEXTS } from '../task.messages';
import { DueChips } from './DueChips.component';
import { NewTaskStatusChip } from './NewTaskStatusChip.component';
import { PriorityChip } from './PriorityChip.component';
import { QuickAddChip } from './QuickAddChip.component';

export function QuickAddForm({
  draft,
  titleError,
  dueError,
  saveError,
  canAddTask,
  isSaving,
  unconfirmedSave,
  calendarSettings,
  autoFocus = false,
  onChangeTitle,
  onChangeStatus,
  onChangePriority,
  onChangeDue,
  onAddTask,
  closeLabel,
  onClose,
}: QuickAddFormProps) {
  const colors = useThemeColors();
  const canChoose = canAddTask && !isSaving;
  const [areMoreShown, setMoreShown] = useState(false);
  const isMoreShown = areMoreShown || draft.priority !== 'none';

  return (
    <QuickAddBox
      texts={QUICK_ADD_TASK_TEXTS}
      value={draft.title}
      fieldError={titleError}
      saveError={saveError}
      canAdd={canAddTask}
      isSaving={isSaving}
      unconfirmedSave={unconfirmedSave}
      autoFocus={autoFocus}
      chips={
        <>
          <QuickAddChip
            label="More properties"
            leading={
              <Plus
                size={16}
                color={colors.mutedForeground}
                strokeWidth={iconStrokeWidth}
                aria-hidden
              />
            }
            isChosen={isMoreShown}
            isExpanded={isMoreShown}
            canChoose={canChoose}
            onPress={() => setMoreShown(isShown => !isShown)}
          />
          <NewTaskStatusChip
            status={draft.status}
            canChoose={canChoose}
            onChangeStatus={onChangeStatus}
          />
          <DueChips
            due={draft.due}
            repeat={draft.repeat}
            canChoose={canChoose}
            calendarSettings={calendarSettings}
            onChangeDue={onChangeDue}
          />
          {isMoreShown && (
            <PriorityChip
              priority={draft.priority}
              canChoose={canChoose}
              onChangePriority={onChangePriority}
            />
          )}
        </>
      }
      footer={<FormErrorMessage message={dueError} />}
      closeLabel={closeLabel}
      onChangeValue={onChangeTitle}
      onAdd={onAddTask}
      onClose={onClose}
    />
  );
}
