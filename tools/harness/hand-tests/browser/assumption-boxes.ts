import { readAssumption, writeAnswerText, type AssumptionNote } from '../assumption-notes.domain';
import { make } from './elements';
import type { MessagePictures } from './message-pictures';
import { formatMessage } from './message-view';

export class AssumptionBoxes {
  notes: AssumptionNote[] = [];

  constructor(
    private readonly ticketNumber: number,
    private readonly watchField: (field: HTMLTextAreaElement, onInput: () => void) => void
  ) {}

  makeMessage(
    text: string,
    pictures: MessagePictures
  ): { content: HTMLElement[]; otherNotes: AssumptionNote[] } {
    const before = this.notes;
    this.notes = [];
    const content = formatMessage(text, pictures, (number, item) =>
      this.makeBox(before, number, item)
    );
    const otherNotes = before.filter(
      ({ sentence }) => !this.notes.some(note => note.sentence === sentence)
    );
    return { content, otherNotes };
  }

  makeUnsentNotes(): HTMLElement[] {
    const text = writeAnswerText(this.notes, '');
    return text === '' ? [] : [make('h3', {}, 'Your unsent notes'), make('p', {}, text)];
  }

  private makeBox(before: AssumptionNote[], number: number, item: string): HTMLElement[] {
    const assumption = readAssumption(number, item);

    if (assumption === undefined) {
      return [];
    }

    const text = before.find(({ sentence }) => sentence === assumption.sentence)?.text ?? '';
    const note: AssumptionNote = { ...assumption, text };
    const label = `Note on assumption ${number} of #${this.ticketNumber}`;
    const field = make('textarea', {
      'aria-label': label,
      placeholder: 'Correct this.',
      rows: '1',
    });
    field.value = text;
    this.notes.push(note);
    this.watchField(field, () => (note.text = field.value));
    return [make('div', { class: 'notes' }, field)];
  }
}
