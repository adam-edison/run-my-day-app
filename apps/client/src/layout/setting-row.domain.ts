import type { ComponentType, PropsWithChildren } from 'react';
import type { GestureResponderEvent } from 'react-native';

import type { IconProps } from '../form/form.domain';

export type SettingRowProps = PropsWithChildren<{
  label: string;
  note?: string;
}>;

export interface SettingValueRowProps {
  label: string;
  value: string;
  canEdit: boolean;
  popup?: 'dialog' | 'menu';
  arrow?: ComponentType<IconProps>;
  onPress: (event: GestureResponderEvent) => void;
}

export type IconSettingRowProps = PropsWithChildren<{
  icon: ComponentType<IconProps>;
  label: string;
  value?: string;
  isValueWhole?: boolean;
}>;

export interface OpenRowProps {
  label: string;
  value?: string;
  onPress: () => void;
}

export interface ProgressRowProps {
  icon?: ComponentType<IconProps>;
  label?: string;
  progressLabel: string;
  value: number;
  total: number;
  text: string;
}

export interface SettingActionRowProps {
  title: string;
  isStrong?: boolean;
  isDisabled: boolean;
  onPress: () => void;
}

export type PageNoticeProps = PropsWithChildren<{
  text: string;
  isAlert?: boolean;
}>;

export type PageNoteProps = PropsWithChildren<{
  isLive?: boolean;
}>;
