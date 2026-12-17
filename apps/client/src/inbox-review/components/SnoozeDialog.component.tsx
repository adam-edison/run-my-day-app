import { toDateLabel } from '@run-my-day/core/task';
import type { SnoozeChoice } from '@run-my-day/core/inbox-review';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { spacing } from '../../theme/theme.domain';
import type { SnoozeDialogProps } from '../inbox-review.domain';
import { SNOOZE_CHOICE_NAMES } from '../inbox-review.messages';
import { SnoozeDatePage } from './SnoozeDatePage.component';

export function SnoozeDialog({
  isOpen,
  choices,
  calendarSettings,
  onChoose,
  onPickDate,
  onClose,
}: SnoozeDialogProps) {
  const [isPickingDate, setIsPickingDate] = useState(false);

  if (isOpen && isPickingDate) {
    return (
      <SnoozeDatePage
        calendarSettings={calendarSettings}
        onPickDate={(date, time) => {
          setIsPickingDate(false);
          onPickDate(date, time);
        }}
        onClose={() => {
          setIsPickingDate(false);
          onClose();
        }}
      />
    );
  }

  return (
    <Dialog title="Snooze until" isOpen={isOpen} isDismissible onClose={onClose}>
      <View style={styles.choices}>
        {choices.map(choice => (
          <Button
            key={choice.name}
            title={toChoiceTitle(choice, calendarSettings.today)}
            onPress={() => onChoose(choice)}
          />
        ))}
        <Button title="Pick a date and time" onPress={() => setIsPickingDate(true)} />
      </View>
    </Dialog>
  );
}

function toChoiceTitle({ name, date, time }: SnoozeChoice, today: string): string {
  const day = date === today || name === 'tomorrow' ? '' : `${toDateLabel(date)}, `;
  return `${SNOOZE_CHOICE_NAMES[name]} · ${day}${time}`;
}

const styles = StyleSheet.create({
  choices: { gap: spacing.sm },
});
