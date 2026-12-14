import { toDayAndTimeDraft } from './day-and-time-draft.helpers';
import type { FirstUseSettingsInput } from './day-and-time-screen.domain';

export async function saveFirstSettings({
  dayAndTimeApi,
  deviceTimeZone,
  signal,
}: FirstUseSettingsInput): Promise<void> {
  const history = await dayAndTimeApi.listDayAndTimeHistory(signal);
  const { timeZone, ...defaults } = toDayAndTimeDraft(history, deviceTimeZone);

  if (history.length > 0 || timeZone === null) {
    return;
  }

  await dayAndTimeApi.saveDayAndTime({ ...defaults, timeZone }, signal);
}
