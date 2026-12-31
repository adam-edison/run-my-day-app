import {
  dialHourRings,
  dialMinuteMarks,
  toClockView,
  toHourPoint,
  toMinutePoint,
  toTwoDigits,
} from '@run-my-day/core/due-dialog';
import { View } from 'react-native';

import { type DueClockProps, dialRadius } from '../due-clock.domain';
import { DueClockFace } from './DueClockFace.component';
import { DueClockHeader } from './DueClockHeader.component';

const hourChoices = dialHourRings.flatMap(ring =>
  ring.map(hour => ({
    value: hour,
    label: toTwoDigits(hour),
    point: toHourPoint(hour, dialRadius),
  }))
);

const minuteChoices = dialMinuteMarks.map(minute => ({
  value: minute,
  label: toTwoDigits(minute),
  point: toMinutePoint(minute, dialRadius.outer),
}));

export function DueClock({
  time,
  mode,
  canEdit,
  onChooseHour,
  onChooseMinute,
  onChooseMode,
}: DueClockProps) {
  const view = toClockView(time);

  return (
    <View>
      <DueClockHeader view={view} mode={mode} onChangeMode={onChooseMode} />
      {mode === 'hour' ? (
        <DueClockFace
          label="Hour"
          choices={hourChoices}
          chosenValue={view.hasTime ? view.hour : null}
          handPoint={view.hasTime ? toHourPoint(view.hour, dialRadius) : null}
          canEdit={canEdit}
          onPressValue={onChooseHour}
        />
      ) : (
        <DueClockFace
          label="Minute"
          choices={minuteChoices}
          chosenValue={view.hasTime ? view.minute : null}
          handPoint={view.hasTime ? toMinutePoint(view.minute, dialRadius.outer) : null}
          canEdit={canEdit}
          onPressValue={onChooseMinute}
          onDragMinute={onChooseMinute}
        />
      )}
    </View>
  );
}
