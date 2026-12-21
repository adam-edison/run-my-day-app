import type { ReactNode } from 'react';

export interface ValueBadge {
  content: ReactNode;
  description: string;
}

export interface FieldMessageInput {
  hint: string | undefined;
  errorMessage: string | null;
  id: string;
}

export interface FieldDescriptionInput extends FieldMessageInput {
  isRequired: boolean;
  badge: ValueBadge | undefined;
  badgeId: string;
}
