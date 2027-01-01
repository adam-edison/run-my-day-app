import { stepStatusLabels } from '@run-my-day/core/task';
import { useState } from 'react';

import { ChoiceMenu } from '../../form/components/ChoiceMenu.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { useKeptDigits } from '../hooks/use-kept-digits.hook';
import type { StepStatusRowProps } from '../task.domain';
import { StepTimeSpentDialog } from './StepTimeSpentDialog.component';
import { SettingValueRow } from '../../layout/components/SettingValueRow.component';

export function StepStatusRow({ step, stepActions, access }: StepStatusRowProps) {
  const { key, title, status, estimateSeconds } = step;
  const menu = useMenuAnchor();
  const [isAskingTime, setIsAskingTime] = useState(false);
  const keptDigits = useKeptDigits(() => setIsAskingTime(false))('time');
  const choices = (['ready', 'done'] as const).map(value => ({
    value,
    label: stepStatusLabels[value],
    isDisabled: access !== 'open' && value !== status,
  }));

  return (
    <>
      <SettingValueRow
        label="Status"
        value={stepStatusLabels[status]}
        canEdit={access !== 'locked'}
        popup="menu"
        onPress={menu.open}
      />
      <ChoiceMenu
        label="Status"
        menu={menu}
        choices={choices}
        selectedValue={status}
        isChosenAfterClose
        onChoose={value => {
          if (value === status) {
            return;
          }

          if (value === 'done') {
            setIsAskingTime(true);
          } else {
            stepActions.setStepReady(key);
          }
        }}
      />
      {isAskingTime && (
        <StepTimeSpentDialog
          {...keptDigits}
          stepTitle={title}
          estimateSeconds={estimateSeconds}
          onChoose={timeSpentSeconds => {
            stepActions.markStepDone(key, timeSpentSeconds);
            keptDigits.onClose();
          }}
        />
      )}
    </>
  );
}
