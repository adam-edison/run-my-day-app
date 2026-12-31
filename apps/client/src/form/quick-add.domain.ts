import type { ComponentRef, PropsWithChildren, ReactNode, RefObject } from 'react';
import type { TextInput } from 'react-native';

export type AddFormFrameProps = PropsWithChildren<{
  fieldLabel: string;
  placeholder: string;
  addLabel: string;
  isShown: boolean;
  title: string;
  titleError?: string | null;
  isSaving?: boolean;
  addedName: string | null;
  canAddWithoutTitle?: boolean;
  footer?: ReactNode;
  onChangeTitle: (title: string) => void;
  onClear: () => void;
  onAdd: () => void;
  onAddNext: () => void;
  onAddAndOpen?: () => void;
}>;

export interface AddedName {
  name: string | null;
  show: (name: string) => void;
  hide: () => void;
}

export interface AddedMessageProps {
  name: string | null;
  look?: 'plain' | 'belowTitle' | 'belowValues';
}

export interface AddFormTitleProps extends Pick<
  AddFormFrameProps,
  'fieldLabel' | 'placeholder' | 'title' | 'titleError' | 'onChangeTitle' | 'onClear'
> {
  ref: RefObject<ComponentRef<typeof TextInput> | null>;
  isSaving: boolean;
  onSubmit: () => void;
}
