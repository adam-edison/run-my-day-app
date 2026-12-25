import { formatText, make, makeButton, makeIcon } from './elements';
import type { CaseResult, TestStep } from '../hand-test.domain';
import {
  addScreenshot,
  isPassedBefore,
  removeScreenshot,
  saveEntry,
  type OpenCase,
  type OpenTest,
} from './entries';
import { describeDate } from './times';

const PICTURE_TYPES = 'image/png,image/jpeg,image/webp';
const TYPING_PAUSE = 400;
const COPIED_TIME = 1500;

interface ResultButton {
  result: CaseResult;
  text: string;
  icon: string;
}

const RESULT_BUTTONS: ResultButton[] = [
  { result: 'passed', text: 'Passed', icon: 'check' },
  { result: 'failed', text: 'Failed', icon: 'cross' },
];

export interface TestView {
  test: OpenTest;
  showCount: () => void;
  follow: (change: Promise<void>) => void;
}

export function makeCase(view: TestView, listed: OpenCase): HTMLElement {
  const { number, testCase, label } = listed;
  const heading = `${number}. ${testCase.title}`;
  const body = makeBody(view, listed);
  const { passedAt } = listed.entry;

  if (!isPassedBefore(listed) || passedAt === null) {
    const labels = label === undefined ? [] : [make('span', {}, label)];
    const head = make('h2', { class: 'casehead' }, heading, ...labels);
    return make('section', { 'aria-label': heading }, head, body);
  }

  const passed = `Passed ${describeDate(passedAt)}, not changed`;
  body.hidden = true;
  const head = makeButton(
    { class: 'casehead', 'aria-expanded': 'false' },
    [heading, make('span', {}, passed)],
    () => {
      body.hidden = !body.hidden;
      head.setAttribute('aria-expanded', String(!body.hidden));
    }
  );
  return make('section', { 'aria-label': heading }, head, body);
}

function makeBody(view: TestView, listed: OpenCase): HTMLElement {
  const { steps, expected } = listed.testCase;
  return make(
    'div',
    { class: 'casebody' },
    make('h3', {}, 'Steps'),
    make('ol', {}, ...steps.map(makeStep)),
    make('h3', {}, 'Expected'),
    make('ul', {}, ...expected.map(text => make('li', {}, ...formatText(text)))),
    makeResults(view, listed),
    makeNotes(view, listed)
  );
}

function makeStep({ text, code }: TestStep): HTMLElement {
  const step = make('li', {}, ...formatText(text));

  if (code !== undefined) {
    const copy = makeButton({ class: 'copy' }, ['Copy'], () => void copyCode(copy, code));
    step.append(make('div', { class: 'code' }, make('pre', { tabindex: '0' }, code), copy));
  }

  return step;
}

async function copyCode(button: HTMLButtonElement, code: string): Promise<void> {
  const label = await navigator.clipboard.writeText(code).then(
    () => 'Copied',
    () => 'Not copied'
  );
  button.textContent = label;
  setTimeout(() => (button.textContent = 'Copy'), COPIED_TIME);
}

function makeResults(view: TestView, listed: OpenCase): HTMLElement {
  const buttons = RESULT_BUTTONS.map(({ result, text, icon }) =>
    makeButton({ class: result }, [makeIcon(icon, 17), text], () => {
      listed.entry.result = listed.entry.result === result ? null : result;
      showResult(buttons, listed);
      view.follow(saveEntry(view.test, listed));
    })
  );
  showResult(buttons, listed);
  return make('div', { class: 'pair' }, ...buttons);
}

function showResult(buttons: HTMLButtonElement[], { entry }: OpenCase): void {
  buttons.forEach(button =>
    button.setAttribute('aria-pressed', String(button.className === entry.result))
  );
}

function makeNotes(view: TestView, listed: OpenCase): HTMLElement {
  const field = make('textarea', {
    'aria-label': 'Notes',
    placeholder: 'Notes. Paste a screenshot here.',
  });
  const pictures = make('div', { class: 'shots' });
  const picker = make('input', { type: 'file', accept: PICTURE_TYPES, multiple: '', hidden: '' });
  const add = [makeIcon('plus', 17), 'Add a screenshot'];
  field.value = listed.entry.notes;
  watchNotes(view, listed, field);
  field.addEventListener('paste', event => {
    const files = [...(event.clipboardData?.files ?? [])];

    if (files.length > 0) {
      event.preventDefault();
      view.follow(addPictures(view, listed, { pictures, files }));
    }
  });
  picker.addEventListener('change', () => {
    const files = [...(picker.files ?? [])];
    view.follow(addPictures(view, listed, { pictures, files }));
    picker.value = '';
  });
  pictures.append(...listed.entry.screenshots.map(name => makePicture(view, listed, name)));
  return make(
    'div',
    { class: 'notes' },
    field,
    pictures,
    makeButton({ class: 'addshot' }, add, () => picker.click()),
    picker
  );
}

function watchNotes(view: TestView, listed: OpenCase, field: HTMLTextAreaElement): void {
  let timer = 0;
  field.addEventListener('input', () => {
    listed.entry.notes = field.value;
    listed.entry.isSent = false;
    listed.isUnsaved = true;
    clearTimeout(timer);
    timer = window.setTimeout(() => view.follow(saveEntry(view.test, listed)), TYPING_PAUSE);
    view.showCount();
  });
}

async function addPictures(
  view: TestView,
  listed: OpenCase,
  { pictures, files }: { pictures: HTMLElement; files: File[] }
): Promise<void> {
  for (const file of files) {
    const fileName = await addScreenshot(view.test, listed, file);
    pictures.append(makePicture(view, listed, fileName));
  }
}

function makePicture(view: TestView, listed: OpenCase, fileName: string): HTMLElement {
  const source = `/screenshots/${fileName}`;
  const image = make('img', { src: source, alt: 'Screenshot' });
  const open = makeButton({ 'aria-label': 'Open the screenshot' }, [image], () =>
    showFullSize(source)
  );
  const remove = makeButton(
    { class: 'remove', 'aria-label': 'Remove the screenshot' },
    [makeIcon('cross', 14)],
    () => view.follow(removeScreenshot(listed, fileName).then(() => picture.remove()))
  );
  const picture = make('div', { class: 'shot' }, open, remove);
  return picture;
}

function showFullSize(source: string): void {
  const dialog = document.querySelector('dialog');
  dialog?.querySelector('img')?.setAttribute('src', source);
  dialog?.showModal();
}
