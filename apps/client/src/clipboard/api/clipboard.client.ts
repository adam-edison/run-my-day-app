import type { ClipboardInterface } from '../clipboard.domain';

export class ClipboardClient implements ClipboardInterface {
  async copyText(): Promise<void> {
    throw new Error('Copying text works only in a browser');
  }
}
