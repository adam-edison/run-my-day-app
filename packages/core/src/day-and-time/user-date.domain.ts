import type { Temporal } from 'temporal-polyfill';

import type { DayAndTimeSettings } from './day-and-time.domain';

export interface SettingsChain {
  settings: DayAndTimeSettings;
  earliestDate: Temporal.PlainDate | null;
}
