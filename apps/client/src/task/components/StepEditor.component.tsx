import { useState } from 'react';
import { View } from 'react-native';

import { PageMessage } from '../../layout/components/PageMessage.component';
import type { StepEditorProps } from '../task.domain';
import { STEP_NOT_FOUND } from '../task.messages';
import { StepGroupSettings } from './StepGroupSettings.component';
import { StepSettings } from './StepSettings.component';

export function StepEditor({
  taskId,
  step,
  group,
  stepActions,
  nameError,
  isTaskOpen,
  statusAccess,
  saveStatus,
  onOpenSounds,
  onBack,
  onOpenMusic,
  onOpenTask,
}: StepEditorProps) {
  const [isUngrouped, setIsUngrouped] = useState(false);

  if (isUngrouped) {
    return null;
  }

  if (step !== undefined) {
    return (
      <View role="form" aria-label="Edit step">
        <StepSettings
          taskId={taskId}
          step={step}
          stepActions={stepActions}
          nameError={nameError}
          canEdit={isTaskOpen && step.status !== 'done'}
          statusAccess={statusAccess}
          saveStatus={saveStatus}
          onOpenSounds={onOpenSounds}
          onOpenMusic={onOpenMusic}
          onOpenTask={onOpenTask}
        />
      </View>
    );
  }

  if (group !== undefined) {
    return (
      <View role="form" aria-label="Edit step group">
        <StepGroupSettings
          group={group}
          stepActions={stepActions}
          nameError={nameError}
          canEdit={isTaskOpen}
          onUngroup={() => {
            setIsUngrouped(true);
            stepActions.ungroup(group.key);
            onBack();
          }}
        />
      </View>
    );
  }

  return <PageMessage kind="empty" message={STEP_NOT_FOUND} />;
}
