import type { ActivityEvent } from '../activity-log/activity-log.domain';
import type { StepMusicValue } from '../run-music/music-setting.domain';
import { toStepMusicText } from '../run-music/music-setting.helpers';
import type { HistoryField, HistoryLabelEvent, HistoryValue } from './history-screen.domain';

export function toText(text: string): HistoryValue {
  return { type: 'text', text };
}

export function toList(items: string[]): HistoryValue {
  return { type: 'list', items };
}

export function toTextOr(emptyText: string) {
  return function toTextValue(text: string | null): HistoryValue {
    const shown = text === null || text === '' ? emptyText : text;
    return toText(shown);
  };
}

export function toYesNo(value: boolean | null): HistoryValue {
  return toText(value === true ? 'Yes' : 'No');
}

export function toOnOff(value: boolean | null): HistoryValue {
  return toText(value === true ? 'On' : 'Off');
}

export function toMusic(value: StepMusicValue | null): HistoryValue {
  const text = value === null ? '' : toStepMusicText(value);
  return toText(text);
}

export function toKnownField(label: string, text: string): HistoryField[] {
  return text === '' ? [] : [toTextField(label, text)];
}

export function toTextField(label: string, text: string): HistoryField {
  return { label, type: 'value', value: toText(text) };
}

export function isLabelEvent(event: ActivityEvent): event is HistoryLabelEvent {
  return event.itemType === 'category' || event.itemType === 'tag';
}
