import type { ListedHandTest } from '../hand-test.domain';

const SVG = 'http://www.w3.org/2000/svg';
const ASSUMPTION = '[assumption]';

type Attributes = Record<string, string>;

export function make<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  attributes: Attributes = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[Tag] {
  const element = document.createElement(tag);
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
  element.append(...children);
  return element;
}

export function makeButton(
  attributes: Attributes,
  children: (Node | string)[],
  onPress: () => void
): HTMLButtonElement {
  const button = make('button', { type: 'button', ...attributes }, ...children);
  button.addEventListener('click', onPress);
  return button;
}

export function makeIcon(name: string, size: number): SVGSVGElement {
  const icon = document.createElementNS(SVG, 'svg');
  const use = document.createElementNS(SVG, 'use');
  icon.setAttribute('width', String(size));
  icon.setAttribute('height', String(size));
  icon.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', `#${name}`);
  icon.append(use);
  return icon;
}

export function makePictureButton(source: string, name: string): HTMLElement {
  const image = make('img', { src: source, alt: name });
  return makeButton({ 'aria-label': `Open the ${name}` }, [image], () => showFullSize(source));
}

export function makeProblem(message: string): HTMLElement {
  return make('p', { class: 'empty', role: 'alert' }, message);
}

export function keepChildren(parent: Element, wanted: HTMLElement[]): void {
  const before = [...parent.children];
  const children = wanted.map(child =>
    child.parentElement === parent
      ? child
      : (before.find(other => other.isEqualNode(child) && !wanted.includes(other as HTMLElement)) ??
        child)
  );
  before.filter(child => !children.includes(child)).forEach(child => child.remove());
  const { activeElement } = document;
  const inUse = children.findIndex(child => child.contains(activeElement));
  const start = Math.max(inUse, 0);

  if (children[start]?.parentElement !== parent) {
    parent.prepend(...children.slice(start, start + 1));
  }

  children.slice(start).reduce((before, child) => {
    if (before.nextElementSibling !== child) {
      before.after(child);
    }

    return child;
  });
  children.slice(0, start + 1).reduceRight((after, child) => {
    if (child.nextElementSibling !== after) {
      after.before(child);
    }

    return child;
  });
}

export function showGroup(main: HTMLElement, title: string, rows: HTMLElement[]): HTMLElement {
  const section =
    main.querySelector<HTMLElement>(`.list[aria-label="${title}"]`) ??
    make('section', { class: 'list', 'aria-label': title });
  const tickets = rows.filter(row => row.matches('.row'));
  const count = tickets.length === 0 ? [] : [' ', make('em', {}, String(tickets.length))];
  keepChildren(section, [make('h2', { class: 'group' }, title, ...count), ...rows]);
  return section;
}

export function formatText(text: string): (Node | string)[] {
  const isAssumption = text.startsWith(ASSUMPTION);
  const shown = isAssumption ? text.slice(ASSUMPTION.length).trim() : text;
  const parts = shown
    .split(/`([^`]+)`/)
    .map((part, index) => (index % 2 === 1 ? make('code', {}, part) : part));
  return isAssumption ? [...parts, ' ', make('span', { class: 'guess' }, 'assumption')] : parts;
}

export function writeTestTitle({
  ticketNumber,
  title,
}: Pick<ListedHandTest, 'ticketNumber' | 'title'>): string {
  return `#${ticketNumber} ${title}`;
}

function showFullSize(source: string): void {
  const dialog = document.querySelector('dialog');
  dialog?.querySelector('img')?.setAttribute('src', source);
  dialog?.showModal();
}
