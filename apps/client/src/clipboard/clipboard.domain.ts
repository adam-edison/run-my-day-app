export interface ClipboardInterface {
  copyText(text: string): Promise<void>;
}
