import { writeAnswerText } from '../assumption-notes.domain';
import type {
  AnswerInList,
  AnswerState,
  QuestionInList,
  StreamQuestion,
} from '../hand-test.domain';
import { readDraft, removeDraft, saveDraft } from './answer-draft';
import { AssumptionBoxes } from './assumption-boxes';
import { make, makeButton, makeIcon, writeTestTitle } from './elements';
import { sendAnswer } from './entries';

const ANSWER_LINES: Record<AnswerState, string> = {
  undelivered: 'Sent. The work stream gets it soon.',
  undeliveredWhileBusy: 'Sent. The work stream gets it when its current work ends.',
  working: 'The work stream is working on it.',
  delivered: 'The work stream has it, and has not replied yet.',
};
const NOT_WAITING = 'This question is not open right now. Your text stays here.';
const CHANGED = 'The work stream wrote something new. Read it before you send.';

export class QuestionView {
  readonly element: HTMLElement;
  private readonly title = make('b');
  private readonly body = make('div', { class: 'message' });
  private readonly field: HTMLTextAreaElement;
  private readonly problem = make('p', { class: 'bad', role: 'status' });
  private readonly choices = make('div', { class: 'choices' });
  private readonly form: HTMLElement;
  private readonly send = makeButton(
    { class: 'main send', 'aria-keyshortcuts': 'Meta+Enter' },
    ['Send', make('span', { 'aria-hidden': 'true' }, '⌘ Enter')],
    () => void this.sendText()
  );
  private readonly boxes: AssumptionBoxes;
  private shown = '';
  private question: StreamQuestion | undefined;
  private draftQuestionId: string | undefined;
  private answeredQuestionId: string | undefined;

  constructor(
    private readonly ticketNumber: number,
    private readonly followAnswer: () => Promise<void>
  ) {
    const label = `Answer to #${ticketNumber}`;
    const placeholder = 'Answer, or ask for simpler words or designs.';
    this.field = make('textarea', { 'aria-label': label, placeholder });
    this.boxes = new AssumptionBoxes(ticketNumber, (box, onInput) => this.watchField(box, onInput));
    this.showDraft();
    this.watchField(this.field, () => {});
    this.form = make('div', { class: 'notes' }, this.field);
    this.element = make(
      'div',
      { class: 'row question' },
      this.title,
      this.body,
      this.form,
      this.problem,
      this.choices
    );
  }

  get isOpen(): boolean {
    return this.question !== undefined;
  }

  get hasText(): boolean {
    return this.answerText !== '';
  }

  update(listed: QuestionInList): void {
    const newest = JSON.stringify(listed);

    const { question } = listed;
    const isAnswered = question !== undefined && question.id === this.answeredQuestionId;

    if (newest === this.shown || isAnswered) {
      return;
    }

    this.shown = newest;
    this.title.textContent = writeTestTitle(listed);

    if (listed.answer !== undefined) {
      this.showAnswer(listed.answer);
    } else if (question !== undefined && question.id !== this.question?.id) {
      this.showQuestion(question);
    }

    this.question = question;
    this.showControls(listed);
  }

  pause(): void {
    this.shown = '';
    this.question = undefined;
    this.showBox();
    this.problem.textContent = '';
    const line = make('p', { class: 'soft', role: 'status' }, NOT_WAITING);
    this.body.replaceChildren(line, ...this.boxes.makeUnsentNotes());
  }

  private get answerText(): string {
    return writeAnswerText(this.boxes.notes, this.field.value);
  }

  private showAnswer({ text, state }: AnswerInList): void {
    if (text === this.answerText) {
      this.clearText();
    }

    const line = make('p', { class: 'soft', role: 'status' }, ANSWER_LINES[state]);
    this.problem.textContent = '';
    this.body.replaceChildren(
      make('h3', {}, 'You wrote'),
      make('p', {}, text),
      line,
      ...this.boxes.makeUnsentNotes()
    );
  }

  private showQuestion(question: StreamQuestion): void {
    const isNewer = this.hasText && this.draftQuestionId !== question.id;
    this.problem.textContent = isNewer ? CHANGED : '';
    const otherNotes = this.boxes.showIn(this.body, question);

    if (writeAnswerText(otherNotes, '') !== '') {
      this.field.value = writeAnswerText(otherNotes, this.field.value);
      this.saveDraft();
    }
  }

  private watchField(field: HTMLTextAreaElement, onInput: () => void): void {
    field.addEventListener('input', () => {
      onInput();
      this.draftQuestionId = this.question?.id;
      this.saveDraft();
      this.problem.textContent = '';
    });
    field.addEventListener('keydown', event => {
      if (event.key === 'Enter' && event.metaKey) {
        event.preventDefault();
        this.send.click();
      }
    });
  }

  private showControls({ ticketNumber, chatAddress, test }: QuestionInList): void {
    const chat = {
      class: 'main plain',
      href: chatAddress ?? '',
      target: '_blank',
      rel: 'noopener',
      'aria-label': `Claude chat of #${ticketNumber}`,
    };
    const steps = {
      class: 'main plain',
      href: `#${ticketNumber}`,
      'aria-label': `Test steps of #${ticketNumber}`,
    };
    const links = [
      ...(test === undefined ? [] : [make('a', steps, 'Test steps')]),
      ...(chatAddress === undefined ? [] : [make('a', chat, 'Claude chat', makeIcon('open', 16))]),
    ];
    this.showBox();
    this.choices.replaceChildren(...links, this.send);
  }

  private showBox(): void {
    this.send.disabled = !this.isOpen;
    this.send.hidden = !this.isOpen && !this.hasText;
    this.form.hidden = this.send.hidden;
  }

  private async sendText(): Promise<void> {
    const { question, answerText: text } = this;

    if (question === undefined || text === '') {
      this.field.focus();
      return;
    }

    this.send.disabled = true;
    this.problem.textContent = '';

    try {
      await sendAnswer(this.ticketNumber, question.id, text);
      this.answeredQuestionId = question.id;
      this.shown = '';
      this.question = undefined;
      this.showAnswer({ text, state: 'undelivered' });
      this.showBox();
    } catch (error) {
      this.problem.textContent = `Not sent. ${(error as Error).message}`;
      this.send.disabled = false;
    }

    await this.followAnswer();
  }

  private showDraft(): void {
    const { text = '', questionId, notes = [] } = readDraft(this.ticketNumber) ?? {};
    this.field.value = text;
    this.draftQuestionId = questionId;
    this.boxes.notes = notes;
  }

  private saveDraft(): void {
    saveDraft(this.ticketNumber, {
      text: this.field.value,
      questionId: this.draftQuestionId,
      notes: this.boxes.notes,
    });
  }

  private clearText(): void {
    this.field.value = '';
    this.boxes.notes = [];
    removeDraft(this.ticketNumber);
  }
}
