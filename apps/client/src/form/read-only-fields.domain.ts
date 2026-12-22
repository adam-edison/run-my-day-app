import type { ReactNode } from 'react';

export interface ReadOnlyFieldsProps {
  isReadOnly: boolean;
  hasGap?: boolean;
  children: ReactNode;
}
