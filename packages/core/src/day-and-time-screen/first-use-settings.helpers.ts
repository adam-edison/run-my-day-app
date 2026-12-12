import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import { toDayAndTimeDraft } from './day-and-time-draft.helpers';
import type { FirstUseSettingsInput } from './day-and-time-screen.domain';

export async function loadOrSaveFirstSettings({
  dayAndTimeApi,
  deviceTimeZone,
  signal,
}: FirstUseSettingsInput): Promise<DayAndTimeVersion[]> {
  const history = await dayAndTimeApi.listDayAndTimeHistory(signal);

  if (history.length > 0) {
    return history;
  }

  const { timeZone, ...defaults } = toDayAndTimeDraft(history, deviceTimeZone);

  if (timeZone === null) {
    return history;
  }

  const result = await dayAndTimeApi.saveDayAndTime({ ...defaults, timeZone }, signal);
  return result.type === 'saved' ? [result.version] : history;
}
