import type { AssumptionNote } from '../assumption-notes.domain';

export interface AnswerDraft {
  text: string;
  questionId: string | undefined;
  notes?: AssumptionNote[];
}

export function readDraft(ticketNumber: number): AnswerDraft | undefined {
  const saved = localStorage.getItem(toKey(ticketNumber));
  return saved === null ? undefined : (JSON.parse(saved) as AnswerDraft);
}

export function saveDraft(ticketNumber: number, draft: AnswerDraft): void {
  localStorage.setItem(toKey(ticketNumber), JSON.stringify(draft));
}

export function removeDraft(ticketNumber: number): void {
  localStorage.removeItem(toKey(ticketNumber));
}

function toKey(ticketNumber: number): string {
  return `answer-${ticketNumber}`;
}
