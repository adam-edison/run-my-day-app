import { writeAnswerText } from '../assumption-notes.domain';
import type { AnswerInList, QuestionInList, StreamQuestion } from '../hand-test.domain';
import { readQuickAnswer } from '../quick-answer.domain';
import { readDraft, removeDraft, saveDraft } from './answer-draft';
import { makeAnswer } from './answer-view';
import { AssumptionBoxes } from './assumption-boxes';
import { make, makeButton, writeTestTitle } from './elements';
import { sendAnswer } from './entries';
import { makeQuestionLinks } from './question-links';

const NEWER = 'The work stream wrote a newer message.';
const CHANGED = 'The work stream wrote something new. Read it before you send.';

export class QuestionView {
  readonly element: HTMLElement;
  private readonly title = make('b');
  private readonly body = make('div', { class: 'message' });
  private readonly field: HTMLTextAreaElement;
  private readonly problem = make('p', { class: 'bad', role: 'status' });
  private readonly newer = make('p', { class: 'newer', role: 'status', hidden: '' });
  private readonly choices = make('div', { class: 'choices' });
  private readonly form: HTMLElement;
  private readonly send = makeButton({ class: 'main send' }, [], () => void this.sendText());
  private readonly boxes: AssumptionBoxes;
  private shown = '';
  private question: StreamQuestion | undefined;
  private newest: QuestionInList | undefined;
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
      this.newer,
      this.problem,
      this.choices
    );
  }

  get isOpen(): boolean {
    return this.question !== undefined;
  }

  get askedAt(): string {
    return this.question?.writtenAt ?? '';
  }

  get isInUse(): boolean {
    const { activeElement } = document;
    const isTyping =
      activeElement instanceof HTMLTextAreaElement && this.element.contains(activeElement);
    return this.isOpen && (isTyping || this.hasText);
  }

  update(listed: QuestionInList): void {
    const newest = JSON.stringify(listed);

    const { question } = listed;
    const isAnswered = question !== undefined && question.id === this.answeredQuestionId;

    if (newest === this.shown || isAnswered) {
      return;
    }

    if (this.isInUse) {
      this.offerNewer(listed);
      return;
    }

    this.show(listed);
  }

  private get hasText(): boolean {
    return this.answerText !== '';
  }

  private get answerText(): string {
    return writeAnswerText(this.boxes.notes, this.field.value);
  }

  private get quickAnswer(): string {
    return this.hasText ? '' : (readQuickAnswer(this.question?.text ?? '') ?? '');
  }

  private show(listed: QuestionInList): void {
    const { question } = listed;
    this.shown = JSON.stringify(listed);
    this.newer.hidden = true;
    this.title.textContent = writeTestTitle(listed);

    if (listed.answer !== undefined) {
      this.showAnswer(listed.answer);
    } else if (question !== undefined) {
      this.showQuestion(question);
    }

    this.question = question;
    this.showBox();
    this.choices.replaceChildren(...makeQuestionLinks(listed), this.send);
  }

  private offerNewer(listed: QuestionInList): void {
    const isNewer = listed.question !== undefined && listed.question.id !== this.question?.id;

    if (isNewer && this.newer.hidden) {
      const button = makeButton({}, ['Show it'], () => this.show(this.newest ?? listed));
      this.newer.replaceChildren(NEWER, ' ', button);
    }

    this.newest = listed;
    this.newer.hidden = !isNewer;
  }

  private showAnswer(answer: AnswerInList): void {
    if (answer.text === this.answerText) {
      this.clearText();
    }

    this.problem.textContent = '';
    this.body.replaceChildren(...makeAnswer(answer), ...this.boxes.makeUnsentNotes());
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
      this.showBox();
      this.problem.textContent = '';
    });
    field.addEventListener('keydown', event => {
      if (event.key === 'Enter' && event.metaKey) {
        event.preventDefault();
        void (this.hasText && this.sendText());
      }
    });
  }

  private showBox(): void {
    this.send.disabled = !this.isOpen;
    this.send.hidden = !this.isOpen && !this.hasText;
    this.form.hidden = this.send.hidden;
    const shortcut = make('span', { 'aria-hidden': 'true' }, '⌘ Enter');
    this.send.replaceChildren(
      ...(this.quickAnswer === '' ? ['Send', shortcut] : [this.quickAnswer])
    );
  }

  private async sendText(): Promise<void> {
    const { question } = this;
    const text = this.answerText || this.quickAnswer;

    if (question === undefined || text === '') {
      this.field.focus();
      return;
    }

    this.send.disabled = true;
    this.problem.textContent = '';

    try {
      await sendAnswer(this.ticketNumber, question.text, text);
      this.answeredQuestionId = question.id;
      this.shown = '';
      this.question = undefined;
      this.newer.hidden = true;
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
