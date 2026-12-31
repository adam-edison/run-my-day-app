import { writeAnswerText } from '../assumption-notes.domain';
import type { QuestionInList, StreamReply } from '../hand-test.domain';
import { readQuickAnswer } from '../quick-answer.domain';
import { readDraft, removeDraft, saveDraft } from './answer-draft';
import { AssumptionBoxes } from './assumption-boxes';
import { make, makeButton, writeTestTitle } from './elements';
import { markRepliesRead, sendAnswer } from './entries';
import { MessagePictures } from './message-pictures';
import {
  CHANGED,
  makeNewerLine,
  chooseTarget,
  hasNewerMessage,
  makeQuestionBody,
  makeSendLabel,
  toSent,
} from './question-body';
import { makeQuestionLinks } from './question-links';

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
  private listed: QuestionInList | undefined;
  private target: StreamReply | undefined;
  private newest: QuestionInList | undefined;
  private draftQuestionId: string | undefined;
  private answeredId: string | undefined;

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
    return this.target !== undefined;
  }

  get hasQuestion(): boolean {
    return this.isOpen && this.listed?.question !== undefined;
  }

  get askedAt(): string {
    return this.target?.writtenAt ?? '';
  }

  get isInUse(): boolean {
    const { activeElement } = document;
    const isTyping =
      activeElement instanceof HTMLTextAreaElement && this.element.contains(activeElement);
    return this.isOpen && (isTyping || this.hasText);
  }

  update(listed: QuestionInList): void {
    const newest = JSON.stringify(listed);
    const target = chooseTarget(listed);
    const isAnswered = target !== undefined && target.id === this.answeredId;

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
    return this.hasText ? '' : (readQuickAnswer(this.target?.text ?? '') ?? '');
  }

  private show(listed: QuestionInList): void {
    const target = chooseTarget(listed);
    const pictures = new MessagePictures(listed.pictures);
    this.shown = JSON.stringify(listed);
    this.newer.hidden = true;
    this.title.textContent = writeTestTitle(listed);

    if (target === undefined && listed.answer?.text === this.answerText) {
      this.clearText();
    }

    const isChanged = this.hasText && this.draftQuestionId !== target?.id;
    this.problem.textContent = target !== undefined && isChanged ? CHANGED : '';
    const targetText =
      target === undefined ? this.boxes.makeUnsentNotes() : this.makeTarget(target, pictures);
    const onRead = (): void => void this.markRead(listed);
    this.body.replaceChildren(...makeQuestionBody(listed, { targetText, onRead, pictures }));
    this.listed = listed;
    this.target = target;
    this.showBox();
    this.choices.replaceChildren(...makeQuestionLinks(listed), this.send);
  }

  private makeTarget({ text }: StreamReply, pictures: MessagePictures): HTMLElement[] {
    const { content, otherNotes } = this.boxes.makeMessage(text, pictures);

    if (writeAnswerText(otherNotes, '') !== '') {
      this.field.value = writeAnswerText(otherNotes, this.field.value);
      this.saveDraft();
    }

    return content;
  }

  private offerNewer(listed: QuestionInList): void {
    const isNewer = hasNewerMessage(this.listed, listed);

    if (isNewer && this.newer.hidden) {
      this.newer.replaceChildren(...makeNewerLine(() => this.show(this.newest ?? listed)));
    }

    this.newest = listed;
    this.newer.hidden = !isNewer;
  }

  private async markRead(listed: QuestionInList): Promise<void> {
    try {
      await markRepliesRead(this.ticketNumber, listed.replies.at(-1)?.writtenAt ?? '');
      this.show({ ...listed, replies: [] });
    } catch (error) {
      this.problem.textContent = `Not saved. ${(error as Error).message}`;
    }

    await this.followAnswer();
  }

  private watchField(field: HTMLTextAreaElement, onInput: () => void): void {
    field.addEventListener('input', () => {
      onInput();
      this.draftQuestionId = this.target?.id;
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
    this.send.replaceChildren(...makeSendLabel(this.quickAnswer));
  }

  private async sendText(): Promise<void> {
    const { listed, target } = this;
    const text = this.answerText || this.quickAnswer;

    if (listed === undefined || target === undefined || text === '') {
      this.field.focus();
      return;
    }

    this.send.disabled = true;
    this.problem.textContent = '';

    try {
      await sendAnswer(this.ticketNumber, target.text, text);
      this.answeredId = target.id;
      this.show(toSent(listed, text));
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
