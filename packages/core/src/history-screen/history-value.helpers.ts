import type { HistoryField, HistoryValue } from './history-screen.domain';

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

export function toKnownField(label: string, text: string): HistoryField[] {
  return text === '' ? [] : [toTextField(label, text)];
}

export function toTextField(label: string, text: string): HistoryField {
  return { label, type: 'value', value: toText(text) };
}
