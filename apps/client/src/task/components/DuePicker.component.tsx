import type { DayOfTheWeek } from '@run-my-day/core/day-and-time';
import {
  type DueDraft,
  type RepeatDraft,
  type SkippedOccurrenceInput,
  toMonthlyOnLabel,
  toShortcutDate,
  toSkippedOccurrence,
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

const maxShadedDates = 60;

const shadedMonths = 3;

export function DuePicker({
  due,
  userToday,
  repeat,
  repeatError,
  canEdit,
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
  const canSkip = isDueValid && isSkippable({ due, repeat, today, firstDayOfWeek });
  const shadedDates = isDueValid ? toShadedDates(due, repeat, firstDayOfWeek) : [];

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
        onSkipOccurrence={() => onSkipOccurrence(today, firstDayOfWeek)}
      />
      <DueCalendar
        label="Calendar"
        focusDate={focusDate}
        chosenDates={[due.date]}
        shadedDates={shadedDates}
        firstDayOfWeek={firstDayOfWeek}
        canEdit={canEdit}
        onPressDate={date => onChangeDue({ ...due, date })}
      />
      <RepeatFields
        repeat={repeat}
        dueDate={due.date}
        repeatError={repeatError}
        firstDayOfWeek={firstDayOfWeek}
        canEdit={canEdit}
        onChangeRepeat={onChangeRepeat}
      />
    </View>
  );
}

function toShadedDates(due: DueDraft, repeat: RepeatDraft, firstDayOfWeek: DayOfTheWeek): string[] {
  if (repeat.preset === 'none') {
    return [];
  }

  const lastDate = toLastShadedDate(due.date);
  const dates: string[] = [];
  let current = { due, repeat };

  while (dates.length < maxShadedDates) {
    const today = current.due.date;
    const next = toSkippedOccurrence({ ...current, today, firstDayOfWeek });

    if (next.type === 'ended' || next.due.date > lastDate) {
      return dates;
    }

    dates.push(next.due.date);
    current = next;
  }

  return dates;
}

function isSkippable(input: SkippedOccurrenceInput): boolean {
  const skipped = toSkippedOccurrence(input);
  return skipped.type === 'skipped';
}

function isCalendarDate(date: string): boolean {
  return toMonthlyOnLabel('day', date) !== '';
}

function toLastShadedDate(date: string): string {
  const [year = 0, month = 1] = date.split('-').map(Number);
  const monthIndex = year * 12 + month - 1 + shadedMonths;
  const lastMonth = String((monthIndex % 12) + 1).padStart(2, '0');
  return `${Math.floor(monthIndex / 12)}-${lastMonth}-31`;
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
