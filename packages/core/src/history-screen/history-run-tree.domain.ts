import type { HistoryEntry, HistoryRunRecord, HistoryStepRunEvent } from './history-screen.domain';

export interface HistoryRunLevel {
  key: string;
  name: string;
  isOpen: boolean;
}

export interface HistoryTreeStep {
  event: HistoryStepRunEvent;
  entry: HistoryEntry;
  levels: HistoryRunLevel[];
}

export interface HistoryTreeInput {
  time: string;
  titleOf: (event: HistoryRunRecord['first']) => string;
  taskTitleOf: (stepRun: HistoryStepRunEvent) => string;
  toStepEntry: (stepRun: HistoryStepRunEvent) => HistoryEntry;
}
