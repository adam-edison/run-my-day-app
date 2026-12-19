import { toDueDraft } from '@run-my-day/core/task-editor';
import { toRepeatText } from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { inputPaddingHorizontal } from '../../form/form.domain';
import { useSlideIn } from '../../theme/hooks/use-slide-in.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { slideInDistance, spacing } from '../../theme/theme.domain';
import { useDueDialog } from '../hooks/use-due-dialog.hook';
import type { DueFieldsProps } from '../due.domain';
import { DueDialog } from './DueDialog.component';
import { DueFieldInput } from './DueFieldInput.component';
import { RepeatLabel } from './RepeatLabel.component';

export function DueFields({
  due,
  completedDue,
  isOverdue,
  isSlidingIn,
  repeat,
  dueError,
  canEdit,
  calendarSettings,
  onChangeDue,
}: DueFieldsProps) {
  const dialog = useDueDialog({ due, repeat, calendarSettings, onChangeDue });
  const colors = useThemeColors();
  const slide = useSlideIn(isSlidingIn);
  const shownDue = completedDue === null ? due : toDueDraft(completedDue);
  const dueText = shownDue.time === '' ? shownDue.date : `${shownDue.date} ${shownDue.time}`;
  const slideStyle = {
    paddingLeft: slide.interpolate({
      inputRange: [0, 1],
      outputRange: [inputPaddingHorizontal + slideInDistance, inputPaddingHorizontal],
    }),
    color: slide.interpolate({ inputRange: [0, 1], outputRange: [colors.card, colors.foreground] }),
  };
  const valueStyle = [
    completedDue !== null && styles.completed,
    isOverdue && styles.underBadge,
    isSlidingIn && slideStyle,
  ];

  return (
    <View style={styles.fields}>
      <DueFieldInput
        fieldRef={dialog.fieldRef}
        value={dueText}
        valueStyle={valueStyle}
        isOverdue={isOverdue}
        errorMessage={dueError}
        canEdit={canEdit}
        onFocus={() => canEdit && dialog.focusField()}
        onOpen={() => canEdit && dialog.open()}
        onClear={() => onChangeDue({ date: '', time: '' }, 'tapped')}
      />
      {repeat !== null && (
        <View style={styles.repeat}>
          <RepeatLabel repeatText={toRepeatText(repeat)} />
        </View>
      )}
      {dialog.isOpen && (
        <DueDialog
          draft={dialog.draft}
          error={dialog.error}
          canEdit={canEdit}
          calendar={dialog.calendar}
          time={dialog.time}
          repeat={dialog.repeat}
          repeatEnds={dialog.repeatEnds}
          setPresses={dialog.setPresses}
          onChangeDraft={dialog.changeDraft}
          onSet={dialog.set}
          onDismiss={dialog.dismiss}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fields: { gap: spacing.md },
  completed: { textDecorationLine: 'line-through' },
  underBadge: { color: 'transparent' },
  repeat: { flexDirection: 'row' },
});
