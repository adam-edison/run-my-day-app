import {
  type DayAndTimeRejection,
  type DayOfTheWeek,
  daysOfTheWeek,
  filterTimeZoneChoices,
} from '@run-my-day/core/day-and-time';
import {
  automaticTimeZone,
  type DayAndTimeDraft,
  type TimeZoneOption,
  toTimeZoneChange,
} from '@run-my-day/core/day-and-time-screen';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { ChoiceField } from '../../form/components/ChoiceField.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import type { Choice } from '../../form/form.domain';
import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { useDayAndTimeScreen } from '../hooks/use-day-and-time-screen.hook';

const HOURS_PER_DAY = 24;

const dayLabels: Record<DayOfTheWeek, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

const errorMessages: Record<DayAndTimeRejection | 'saveUnconfirmed', string> = {
  invalidSettings: 'The server does not accept this time zone. Choose another time zone.',
  unauthorized: 'Your session expired, so your settings were not saved. Choose them again.',
  forbidden: 'You do not have permission to change these settings.',
  saveUnconfirmed: 'The server did not confirm your change. Choose it again to keep it.',
};

const firstDayChoices: Choice[] = daysOfTheWeek.map(day => ({ value: day, label: dayLabels[day] }));

export function DayAndTimeScreen() {
  const { state, deviceTimeZone, timeZoneOptions, retryLoad, choose } = useDayAndTimeScreen();
  const { phase, draft, timeZoneError, rejection, saveUnconfirmed } = state;

  if (phase === 'loading') {
    return <ThemedText aria-live="polite">Loading your settings…</ThemedText>;
  }

  if (phase === 'loadFailed') {
    return (
      <View style={styles.section}>
        <FormErrorMessage message="Your settings could not be loaded." />
        <Button title="Try again" onPress={retryLoad} />
      </View>
    );
  }

  const isSaving = phase === 'saving';
  const errorMessage = toErrorMessage(rejection, saveUnconfirmed);

  return (
    <Card>
      <ThemedText role="heading" aria-level={2} variant="sectionTitle">
        Day and time
      </ThemedText>
      <ChoiceField
        label="Day starts at"
        description="Home and routines roll over at this time."
        choices={toDayStartChoices(draft.dayStartsAt)}
        selectedValue={draft.dayStartsAt}
        emptyLabel="Choose a time"
        disabled={isSaving}
        onChoose={dayStartsAt => choose({ dayStartsAt })}
      />
      <ChoiceField
        label="Time zone"
        choices={timeZoneOptions.map(toChoice)}
        selectedValue={toSelectedTimeZone(draft, timeZoneOptions)}
        emptyLabel="Choose a time zone"
        isOneLine
        errorMessage={timeZoneError}
        disabled={isSaving}
        search={{
          label: 'Search time zones',
          filter: text => filterTimeZoneChoices(timeZoneOptions, text).map(toChoice),
          toNoMatchMessage: text => `No time zone matches "${text}".`,
        }}
        onChoose={value => {
          const change = toTimeZoneChange(value, deviceTimeZone);
          choose(change);
        }}
      />
      <ChoiceField
        label="First day of the week"
        choices={firstDayChoices}
        selectedValue={draft.firstDayOfWeek}
        emptyLabel="Choose a day"
        disabled={isSaving}
        onChoose={day => choose({ firstDayOfWeek: toDayOfTheWeek(day) })}
      />
      {isSaving && (
        <ThemedText variant="muted" aria-live="polite">
          Saving…
        </ThemedText>
      )}
      <FormErrorMessage message={errorMessage} />
    </Card>
  );
}

function toChoice({ timeZone, label, isChoosable }: TimeZoneOption): Choice {
  return { value: timeZone, label, isDisabled: !isChoosable };
}

function toSelectedTimeZone(
  draft: DayAndTimeDraft,
  timeZoneOptions: TimeZoneOption[]
): string | null {
  const followsDevice = timeZoneOptions.some(option => option.timeZone === automaticTimeZone);
  const isAutomatic =
    draft.timeZoneMode === 'automatic' && draft.timeZone !== null && followsDevice;
  return isAutomatic ? automaticTimeZone : draft.timeZone;
}

function toDayStartChoices(dayStartsAt: string): Choice[] {
  const hours = Array.from({ length: HOURS_PER_DAY }, (_, hour) => toClockTime(hour));
  const times = hours.includes(dayStartsAt) ? hours : [...hours, dayStartsAt].sort();
  return times.map(time => ({ value: time, label: toTimeLabel(time) }));
}

function toClockTime(hour: number): string {
  const hourText = String(hour).padStart(2, '0');
  return `${hourText}:00`;
}

function toTimeLabel(time: string): string {
  const [hours = '', minutes = ''] = time.split(':');
  return `${Number(hours)}:${minutes}`;
}

function toDayOfTheWeek(value: string): DayOfTheWeek {
  const day = daysOfTheWeek.find(dayOfTheWeek => dayOfTheWeek === value);

  if (day === undefined) {
    throw new Error('The chosen first day of the week is not a day of the week');
  }

  return day;
}

function toErrorMessage(
  rejection: DayAndTimeRejection | null,
  saveUnconfirmed: boolean
): string | null {
  if (rejection !== null) {
    return errorMessages[rejection];
  }

  if (saveUnconfirmed) {
    return errorMessages.saveUnconfirmed;
  }

  return null;
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
});
