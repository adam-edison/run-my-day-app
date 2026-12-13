import {
  hasLaterOccurrence,
  isCalendarDate,
  toPreviewDates,
  toShortcutDate,
} from '@run-my-day/core/task';
import X from 'lucide-react-native/icons/x';
import { View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { DuePickerProps } from '../repeat.domain';
import { DueCalendar } from './DueCalendar.component';
import { DueShortcuts } from './DueShortcuts.component';
import { RepeatFields } from './RepeatFields.component';

export function DuePicker({
  due,
  userToday,
  repeat,
  repeatError,
  canEdit,
  canSkipOccurrence,
  onChangeDue,
  onChangeRepeat,
  onSkipOccurrence,
  onClose,
}: DuePickerProps) {
  const styles = useStyles();
  const { today, firstDayOfWeek } = userToday;
  const isDueValid = isCalendarDate(due.date);
  const focusDate = isDueValid ? due.date : today;
  const isRepeating = repeat.preset !== 'none';
  const preview = { dueDate: due.date, repeat, firstDayOfWeek };
  const canSkip = canSkipOccurrence && isDueValid && hasLaterOccurrence(preview);
  const shadedDates = isDueValid && isRepeating ? toPreviewDates(preview) : [];

  return (
    <View role="group" aria-label="Date picker" style={styles.picker}>
      <View style={styles.header}>
        <ThemedText variant="label" style={styles.title}>
          Date
        </ThemedText>
        <IconButton label="Close the date picker" icon={X} onPress={onClose} />
      </View>
      <DueShortcuts
        canEdit={canEdit}
        canSkip={canSkip}
        isRepeating={isRepeating}
        onChooseShortcut={shortcut =>
          onChangeDue({ ...due, date: toShortcutDate(shortcut, today) })
        }
        onSkipOccurrence={onSkipOccurrence}
      />
      <DueCalendar
        label="Calendar"
        focusDate={focusDate}
        today={today}
        chosenDates={[due.date]}
        shadedDates={shadedDates}
        firstDayOfWeek={firstDayOfWeek}
        canEdit={canEdit}
        onPressDate={date => onChangeDue({ ...due, date })}
      />
      <RepeatFields
        repeat={repeat}
        dueDate={due.date}
        focusDate={focusDate}
        today={today}
        repeatError={repeatError}
        firstDayOfWeek={firstDayOfWeek}
        canEdit={canEdit}
        onChangeRepeat={onChangeRepeat}
      />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  picker: {
    gap: spacing.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  header: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1 },
}));
