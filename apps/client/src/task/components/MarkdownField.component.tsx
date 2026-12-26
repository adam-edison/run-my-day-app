import { useState } from 'react';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { MarkdownFieldProps } from '../notes.domain';
import { FormattedNotes } from './FormattedNotes.component';
import { MarkdownInput } from './MarkdownInput.component';

export function MarkdownField({
  emptyText,
  canEdit,
  isOpenAtStart = false,
  onLeave,
  ...inputProps
}: MarkdownFieldProps) {
  const { label, text, errorMessage } = inputProps;
  const [isEditing, setIsEditing] = useState(isOpenAtStart);
  const [caret, setCaret] = useState<number | null>(null);
  const isEmpty = text.trim() === '';

  if (!isEditing && !isEmpty && errorMessage === null) {
    return (
      <FormattedNotes
        label={label}
        notes={text}
        canEdit={canEdit}
        onEdit={position => {
          setIsEditing(true);
          setCaret(position);
        }}
      />
    );
  }

  if (!canEdit) {
    return (
      <ThemedText
        variant="muted"
        style={{ paddingHorizontal: cardPadding, paddingVertical: 9, fontSize: 14, lineHeight: 19 }}
      >
        {isEmpty ? emptyText : text}
      </ThemedText>
    );
  }

  return (
    <MarkdownInput
      {...inputProps}
      isFocusedAtStart={isEditing}
      caret={caret}
      onReleaseCaret={() => setCaret(null)}
      onFocus={() => setIsEditing(true)}
      onBlur={() => {
        setIsEditing(false);
        setCaret(null);
        onLeave?.();
      }}
    />
  );
}
