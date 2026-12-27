import { type DayOfTheWeek, daysOfTheWeek } from '@run-my-day/core/day-and-time';
import { toTimeZoneChange } from '@run-my-day/core/day-and-time-screen';
import Calendar from 'lucide-react-native/icons/calendar';
import Timer from 'lucide-react-native/icons/timer';

import { SettingChoiceRow } from '../../form/components/SettingChoiceRow.component';
import type { Choice } from '../../form/form.domain';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { PageNote } from '../../layout/components/PageNote.component';
import { PageNotice } from '../../layout/components/PageNotice.component';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { dayLabels, firstDayChoices, toErrorMessage } from '../day-and-time.messages';
import { useDayAndTimeScreen } from '../hooks/use-day-and-time-screen.hook';
import { TimeZoneRow } from './TimeZoneRow.component';

const HOURS_PER_DAY = 24;

export function DayAndTimeScreen() {
  const { state, deviceTimeZone, timeZoneOptions, retryLoad, choose } = useDayAndTimeScreen();
  const { phase, draft, timeZoneError, rejection, saveUnconfirmed } = state;

  useScreenTitleNote({ text: 'Settings', place: 'above' });

  if (phase === 'loading') {
    return <PageMessage kind="loading" message="Loading your settings…" />;
  }

  if (phase === 'loadFailed') {
    return (
      <PageMessage kind="failed" message="Your settings could not be loaded." onRetry={retryLoad} />
    );
  }

  const isSaving = phase === 'saving';
  const errorMessage = timeZoneError ?? toErrorMessage(rejection, saveUnconfirmed);

  return (
    <>
      {errorMessage !== null && <PageNotice text={errorMessage} isAlert />}
      <SettingChoiceRow
        icon={Timer}
        label="Day starts at"
        valueText={draft.dayStartsAt}
        choices={toDayStartChoices(draft.dayStartsAt)}
        selectedValue={draft.dayStartsAt}
        isDisabled={isSaving}
        onChoose={dayStartsAt => choose({ dayStartsAt })}
      />
      <TimeZoneRow
        options={timeZoneOptions}
        draft={draft}
        isDisabled={isSaving}
        onChoose={value => {
          const change = toTimeZoneChange(value, deviceTimeZone);
          choose(change);
        }}
      />
      <SettingChoiceRow
        icon={Calendar}
        label="First day of the week"
        valueText={dayLabels[draft.firstDayOfWeek]}
        choices={firstDayChoices}
        selectedValue={draft.firstDayOfWeek}
        isDisabled={isSaving}
        onChoose={day => choose({ firstDayOfWeek: toDayOfTheWeek(day) })}
      />
      <PageNote>Home and routines start their new day at the time above.</PageNote>
      {isSaving && <PageNote isLive>Saving…</PageNote>}
    </>
  );
}

function toDayStartChoices(dayStartsAt: string): Choice[] {
  const hours = Array.from({ length: HOURS_PER_DAY }, (_, hour) => toClockTime(hour));
  const times = hours.includes(dayStartsAt) ? hours : [...hours, dayStartsAt].sort();
  return times.map(time => ({ value: time, label: time }));
}

function toClockTime(hour: number): string {
  const hourText = String(hour).padStart(2, '0');
  return `${hourText}:00`;
}

function toDayOfTheWeek(value: string): DayOfTheWeek {
  const day = daysOfTheWeek.find(dayOfTheWeek => dayOfTheWeek === value);

  if (day === undefined) {
    throw new Error('The chosen first day of the week is not a day of the week');
  }

  return day;
}
