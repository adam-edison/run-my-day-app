import type { ComponentType } from 'react';

import type { IconProps } from './form.domain';

type ButtonVariant = 'primary' | 'secondary' | 'destructive';

export interface ButtonProps {
  title: string;
  icon?: ComponentType<IconProps>;
  variant?: ButtonVariant;
  disabled?: boolean;
  'aria-busy'?: boolean;
  'aria-label'?: string;
  onPress: () => void;
}

export interface SubmitButtonProps {
  title: string;
  busyTitle: string;
  variant?: ButtonVariant;
  isBusy: boolean;
  disabled?: boolean;
  onPress: () => void;
}
