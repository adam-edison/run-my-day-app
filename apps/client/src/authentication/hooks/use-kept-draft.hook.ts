import type { KeptDraft, KeptDraftInput } from '../kept-draft.domain';
import { useAddressKey, useKeepOnExpiry, useRestoreKeptInput } from './use-kept-input.hook';

export function useKeptDraft<Draft>({
  name,
  isOpen,
  saveStatus,
  drafts,
  send,
}: KeptDraftInput<Draft>): void {
  const key = useAddressKey(name);
  const { savedDraft, draft } = drafts;
  const unsaved: KeptDraft<Draft> = { saved: savedDraft, draft };
  useKeepOnExpiry(key, isOpen && saveStatus !== 'saved' ? unsaved : null);
  useRestoreKeptInput<KeptDraft<Draft>>(key, isOpen, kept =>
    send({ type: 'draftRestored', ...kept })
  );
}
