import type { ClipboardInterface } from '../clipboard.domain';

export class ClipboardClient implements ClipboardInterface {
  async copyText(text: string): Promise<void> {
    await navigator.clipboard.writeText(text);
  }
}
