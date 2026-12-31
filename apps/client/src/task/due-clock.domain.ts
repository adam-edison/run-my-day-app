import type { ClockMode, ClockView, DialPoint, DialRadii } from '@run-my-day/core/due-dialog';

export const dialRadius: DialRadii = { outer: 92, inner: 60 };

export interface DueClockProps {
  time: string;
  mode: ClockMode;
  canEdit: boolean;
  onChooseHour: (hour: number) => void;
  onChooseMinute: (minute: number) => void;
  onChooseMode: (mode: ClockMode) => void;
}

interface DialChoice {
  value: number;
  label: string;
  point: DialPoint;
}

export interface DueClockFaceProps {
  label: string;
  choices: DialChoice[];
  chosenValue: number | null;
  handPoint: DialPoint | null;
  canEdit: boolean;
  onPressValue: (value: number) => void;
  onDragMinute?: (minute: number) => void;
}

export interface DueClockHeaderProps {
  view: ClockView;
  mode: ClockMode;
  onChangeMode: (mode: ClockMode) => void;
}
