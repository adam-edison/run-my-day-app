import { filterTimeZoneChoices } from '../../../src/day-and-time/time-zone-search.helpers';
import { listTimeZoneChoices } from '../../../src/day-and-time/time-zone.helpers';

export function toTimeZoneLabel(timeZone: string, moment: string): string | undefined {
  const choices = listTimeZoneChoices(moment);
  return choices.find(choice => choice.timeZone === timeZone)?.label;
}

export function searchTimeZones(text: string, moment: string): string[] {
  const choices = listTimeZoneChoices(moment);
  const matches = filterTimeZoneChoices(choices, text);
  return matches.map(choice => choice.timeZone);
}

export function searchTimeZoneLabels(text: string, moment: string): string[] {
  const choices = listTimeZoneChoices(moment);
  const matches = filterTimeZoneChoices(choices, text);
  return matches.map(choice => choice.label);
}
