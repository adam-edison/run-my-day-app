import { toStepStartText } from '@run-my-day/core/announcement';
import { formatEstimate, isAnnouncementOn } from '@run-my-day/core/task';
import { useState } from 'react';

import { SettingSwitch } from '../../form/components/SettingSwitch.component';
import { SectionHeader } from '../../layout/components/SectionHeader.component';
import { StepStartButton } from '../../routine-run/components/StepStartButton.component';
import type { StepDigitEntry } from '../step-dialog.domain';
import type { StepSettingsProps } from '../task.domain';
import { StepDigitDialogs } from './StepDigitDialogs.component';
import { StepMusicRow } from './StepMusicRow.component';
import { StepNameField } from './StepNameField.component';
import { StepStatusRow } from './StepStatusRow.component';
import { SettingValueRow } from '../../layout/components/SettingValueRow.component';

export function StepSettings({
  taskId,
  step,
  stepActions,
  nameError,
  canEdit,
  statusAccess,
  saveStatus,
  onOpenMusic,
}: StepSettingsProps) {
  const [openEntry, setOpenEntry] = useState<StepDigitEntry | null>(null);
  const { key, title, estimateSeconds, loopCount, waitForDone, announcesStart } = step;
  const { runsInBackground = false } = step;

  return (
    <>
      <StepNameField
        label="Step name"
        name={title}
        error={nameError}
        canEdit={canEdit}
        onChangeName={name => stepActions.renameStep(key, name)}
      />
      <StepStatusRow step={step} stepActions={stepActions} access={statusAccess} />
      <SettingValueRow
        label="Length"
        value={formatEstimate(estimateSeconds)}
        canEdit={canEdit}
        onPress={() => setOpenEntry('length')}
      />
      <SettingValueRow
        label="Loops"
        value={String(loopCount)}
        canEdit={canEdit}
        onPress={() => setOpenEntry('loops')}
      />
      {!runsInBackground && (
        <SettingSwitch
          label="Wait for done"
          note="The timer goes on until you press Done."
          isOn={waitForDone}
          isDisabled={!canEdit}
          onChange={isOn => stepActions.changeStepWaitForDone(key, isOn)}
        />
      )}
      <SettingSwitch
        label="Runs in the background"
        note="Do other tasks while it runs."
        isOn={runsInBackground}
        isDisabled={!canEdit}
        onChange={isOn => stepActions.changeStepRunsInBackground(key, isOn)}
      />
      <SectionHeader title="Announce" />
      <SettingSwitch
        label="When it starts"
        note={`"${toStepStartText(title)}"`}
        isOn={isAnnouncementOn(announcesStart)}
        isDisabled={!canEdit}
        onChange={isOn => stepActions.changeStepAnnouncesStart(key, isOn)}
      />
      <StepMusicRow music={step.music} canEdit={canEdit} onPress={onOpenMusic} />
      <StepStartButton
        source={{ type: 'step', id: key, taskId }}
        canStart={canEdit}
        saveStatus={saveStatus}
        isSettled={statusAccess === 'open'}
      />
      <StepDigitDialogs
        openEntry={openEntry}
        name={title}
        isGroup={false}
        onChooseLength={value => stepActions.changeStepEstimate(key, value)}
        onChooseLoops={value => stepActions.changeStepLoopCount(key, value)}
        onClose={() => setOpenEntry(null)}
      />
    </>
  );
}
