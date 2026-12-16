import type { TimeZoneChoice } from '../day-and-time/day-and-time.domain';
import { readOffsetsInMinutes, toDeviceTimeZones } from '../day-and-time/time-zone.helpers';
import type { DayAndTimeDraft, TimeZoneOption } from './day-and-time-screen.domain';

export const automaticTimeZone = 'automatic';

const unlistedDeviceTimeZone = 'unlistedDeviceTimeZone';

export function toTimeZoneOptions(
  timeZoneChoices: TimeZoneChoice[],
  deviceTimeZone: string,
  moment: string
): TimeZoneOption[] {
  const listedOptions = timeZoneChoices.map(choice => ({ ...choice, isChoosable: true }));
  const [devicePrimary] = toDeviceTimeZones(deviceTimeZone);

  if (devicePrimary === undefined) {
    const unlistedOptions = toUnlistedDeviceOptions(deviceTimeZone, moment);
    return [...unlistedOptions, ...listedOptions];
  }

  const deviceChoice = timeZoneChoices.find(choice => choice.timeZone === devicePrimary);

  if (deviceChoice === undefined) {
    return listedOptions;
  }

  const automaticOption = {
    timeZone: automaticTimeZone,
    label: `Automatic: ${deviceChoice.label}`,
    offsetInMinutes: deviceChoice.offsetInMinutes,
    searchTerms: ['Automatic', ...deviceChoice.searchTerms],
    isChoosable: true,
  };
  return [automaticOption, ...listedOptions];
}

export function toTimeZoneChange(value: string, deviceTimeZone: string): Partial<DayAndTimeDraft> {
  if (value === automaticTimeZone) {
    const [timeZone = null] = toDeviceTimeZones(deviceTimeZone);
    return { timeZoneMode: 'automatic', timeZone };
  }

  return { timeZoneMode: 'fixed', timeZone: value };
}

function toUnlistedDeviceOptions(deviceTimeZone: string, moment: string): TimeZoneOption[] {
  const offsetsInMinutes = readOffsetsInMinutes(deviceTimeZone, moment);
  return offsetsInMinutes.map(offsetInMinutes => ({
    timeZone: unlistedDeviceTimeZone,
    label: `Automatic: this device's time zone, ${deviceTimeZone}, is not in the list`,
    offsetInMinutes,
    searchTerms: ['Automatic', deviceTimeZone],
    isChoosable: false,
  }));
}
