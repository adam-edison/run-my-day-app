import type { EditorDrafts, MergeDrafts } from './editor.domain';

export function rebaseDrafts<Draft>(
  { savedDraft, sentDraft, draft }: EditorDrafts<Draft>,
  latest: Draft,
  merge: MergeDrafts<Draft>
): EditorDrafts<Draft> {
  if (sentDraft === null) {
    return { savedDraft: latest, sentDraft, draft: merge(savedDraft, draft, latest) };
  }

  const sent = merge(savedDraft, sentDraft, latest);
  return { savedDraft: latest, sentDraft: sent, draft: merge(sentDraft, draft, sent) };
}

export function settleSentDraft<Draft>({
  savedDraft,
  sentDraft,
  draft,
}: EditorDrafts<Draft>): EditorDrafts<Draft> {
  return { savedDraft: sentDraft ?? savedDraft, sentDraft: null, draft };
}
