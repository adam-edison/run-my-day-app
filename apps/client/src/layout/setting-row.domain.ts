import type { ComponentType, PropsWithChildren } from 'react';

import type { IconProps } from '../form/form.domain';

export type SettingRowProps = PropsWithChildren<{
  label: string;
  note?: string;
}>;

export type IconSettingRowProps = PropsWithChildren<{
  icon: ComponentType<IconProps>;
  label: string;
  value?: string;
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
