import { useState } from 'react';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { MarkdownFieldProps } from '../notes.domain';
import { FormattedNotes } from './FormattedNotes.component';
import { MarkdownInput } from './MarkdownInput.component';

export function MarkdownField({
  emptyText,
  canEdit,
  headers,
  isOpenAtStart = false,
  onLeave,
  ...inputProps
}: MarkdownFieldProps) {
  const { label, text, errorMessage } = inputProps;
  const [isEditing, setIsEditing] = useState(isOpenAtStart);
  const [caret, setCaret] = useState<number | null>(null);
  const [editEnd, setEditEnd] = useState<number | null>(null);
  const isEmpty = text.trim() === '';

  if (!canEdit && isEditing) {
    setIsEditing(false);
  }

  if (!isEmpty && (!canEdit || (!isEditing && errorMessage === null))) {
    return (
      <FormattedNotes
        label={label}
        notes={text}
        headers={headers}
        editEnd={editEnd}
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
        {emptyText}
      </ThemedText>
    );
  }

  return (
    <MarkdownInput
      {...inputProps}
      isFocusedAtStart={isEditing}
      caret={caret}
      onReleaseCaret={() => setCaret(null)}
      onChange={value => {
        headers.expandAll(value);
        inputProps.onChange(value);
      }}
      onFocus={() => {
        setIsEditing(true);
        headers.expandAll(text);
      }}
      onBlur={cursor => {
        setIsEditing(false);
        setCaret(null);
        setEditEnd(isEmpty ? null : cursor);
        headers.expandAll(text);
        onLeave?.();
      }}
    />
  );
}
