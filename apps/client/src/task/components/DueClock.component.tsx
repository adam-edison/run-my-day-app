import {
  type DialPoint,
  dialHourRings,
  dialMinuteMarks,
  isClockTime,
  toDialPoint,
  toPartsTime,
  toTimeParts,
} from '@run-my-day/core/task';
import { useState } from 'react';
import { View } from 'react-native';

import {
  type ClockView,
  type DueClockMode,
  type DueClockProps,
  dialRadius,
} from '../repeat.domain';
import { DueClockFace } from './DueClockFace.component';
import { DueClockHeader } from './DueClockHeader.component';

const hoursPerRing = 12;

const minutesPerHour = 60;

const minutesPerMark = 5;

const hourChoices = dialHourRings.flatMap(ring =>
  ring.map(hour => ({ value: hour, label: toTwoDigits(hour), point: toHourPoint(hour) }))
);

const minuteChoices = dialMinuteMarks.map(minute => ({
  value: minute,
  label: toTwoDigits(minute),
  point: toDialPoint({
    index: minute / minutesPerMark,
    count: hoursPerRing,
    radius: dialRadius.outer,
  }),
}));

export function DueClock({ time, canEdit, onChangeTime, onChooseTime }: DueClockProps) {
  const [mode, setMode] = useState<DueClockMode>('hour');
  const [dragMinute, setDragMinute] = useState<number | null>(null);
  const view = toClockView(time, dragMinute);

  return (
    <View>
      <DueClockHeader view={view} mode={mode} onChangeMode={setMode} />
      {mode === 'hour' ? (
        <DueClockFace
          label="Hour"
          choices={hourChoices}
          chosenValue={view.hasTime ? view.hour : null}
          handPoint={view.hasTime ? toHourPoint(view.hour) : null}
          canEdit={canEdit}
          onPressValue={hour => {
            const chosen = toPartsTime({ hour, minute: 0 });
            onChangeTime(chosen);
            setMode('minute');
          }}
        />
      ) : (
        <DueClockFace
          label="Minute"
          choices={minuteChoices}
          chosenValue={view.minute}
          handPoint={toMinutePoint(view.minute)}
          canEdit={canEdit}
          onPressValue={minute => {
            const chosen = toPartsTime({ hour: view.hour, minute });
            setDragMinute(null);
            onChooseTime(chosen);
          }}
          onDragMinute={setDragMinute}
        />
      )}
    </View>
  );
}

function toClockView(time: string, dragMinute: number | null): ClockView {
  if (!isClockTime(time)) {
    return { hasTime: false, hour: 0, minute: 0, time };
  }

  const parts = toTimeParts(time);
  const minute = dragMinute ?? parts.minute;
  return { hasTime: true, hour: parts.hour, minute, time: toPartsTime({ ...parts, minute }) };
}

function toTwoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

function toHourPoint(hour: number): DialPoint {
  const radius = hour < hoursPerRing ? dialRadius.outer : dialRadius.inner;
  return toDialPoint({ index: hour % hoursPerRing, count: hoursPerRing, radius });
}

function toMinutePoint(minute: number): DialPoint {
  return toDialPoint({ index: minute, count: minutesPerHour, radius: dialRadius.outer });
}
