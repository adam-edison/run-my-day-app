import { readMessageParts } from './message-text.domain';

export interface Assumption {
  number: number;
  sentence: string;
}

export interface AssumptionNote extends Assumption {
  text: string;
}

export function readAssumption(number: number, item: string): Assumption | undefined {
  const [first] = readMessageParts(item);
  return first?.kind === 'bold' ? { number, sentence: first.text } : undefined;
}

export function writeAnswerText(notes: AssumptionNote[], text: string): string {
  const written = notes
    .filter(note => note.text.trim() !== '')
    .map(note => {
      const lines = note.text.trim().replaceAll('\n', '\n   ');
      return `${note.number}. ${note.sentence}\n   Note: ${lines}`;
    });
  return [...written, text.trim()].filter(part => part !== '').join('\n\n');
}
