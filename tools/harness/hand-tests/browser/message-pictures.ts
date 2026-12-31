import type { QuestionPicture } from '../hand-test.domain';
import { make, makePictureButton } from './elements';

const WEB_ADDRESS = /^https?:/;

export class MessagePictures {
  private readonly placed = new Set<string>();

  constructor(private readonly pictures: QuestionPicture[]) {}

  makePlaced(address: string, caption: string): HTMLElement {
    const name = address.split('/').at(-1) ?? '';
    const picture = this.pictures.filter(sent => sent.name === name).at(-1);

    if (picture !== undefined) {
      this.placed.add(name);
      return makeLabeled(picture.address, caption);
    }

    return WEB_ADDRESS.test(address)
      ? make('a', { href: address, target: '_blank', rel: 'noopener' }, caption)
      : make('span', { class: 'soft' }, caption);
  }

  makeOthers(): HTMLElement[] {
    const others = this.pictures.filter(({ name }) => !this.placed.has(name));
    const labeled = others.map(({ address, name }) => makeLabeled(address, toLabel(name)));
    return labeled.length === 0 ? [] : [make('div', { class: 'pictures' }, ...labeled)];
  }
}

function makeLabeled(address: string, label: string): HTMLElement {
  return make(
    'span',
    { class: 'picture' },
    makePictureButton(address, label),
    make('span', {}, label)
  );
}

function toLabel(name: string): string {
  const words = name.replace(/\.\w+$/, '').replaceAll(/[-_]+/g, ' ');
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}
