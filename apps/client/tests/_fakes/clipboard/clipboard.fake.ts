import type { ClipboardInterface } from '../../../src/clipboard/clipboard.domain';

export class ClipboardFake implements ClipboardInterface {
  copiedTexts: string[] = [];

  async copyText(text: string): Promise<void> {
    this.copiedTexts.push(text);
  }
}
