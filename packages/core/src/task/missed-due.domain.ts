import { z } from 'zod';

import type { IfMissed, Repeat } from './repeat.domain';

export const missedChoiceSchema = z.enum([
  'keepAll',
  'keepOne',
  'skip',
  'keepOverdue',
  'moveToNextDay',
]);

export type MissedChoice = z.infer<typeof missedChoiceSchema>;

export type DueKind = Repeat['type'] | 'oneTime';

export interface MissedDue {
  isOptional: boolean;
  ifMissed: IfMissed;
}

export interface MissedDueInput extends MissedDue {
  kind: DueKind;
}

export interface MissedOption {
  value: MissedChoice;
  label: string;
  explanation: string;
}

export interface MissedSetting {
  label: string;
  chosen: MissedOption;
  choices: MissedOption[];
}
