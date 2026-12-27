import type { PropsWithChildren, ReactNode } from 'react';

export type AddFormFrameProps = PropsWithChildren<{
  fieldLabel: string;
  placeholder: string;
  addLabel: string;
  isShown: boolean;
  title: string;
  titleError?: string | null;
  isSaving?: boolean;
  canAddWithoutTitle?: boolean;
  footer?: ReactNode;
  onChangeTitle: (title: string) => void;
  onClear: () => void;
  onAdd: () => void;
  onAddAndOpen?: () => void;
}>;
