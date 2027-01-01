import type { ComponentType, Ref } from 'react';

import type { IconProps } from '../form/form.domain';
import type { ViewElement } from './layout.domain';

export interface RowMenuProps {
  name: string;
  actions: { label: string; icon?: ComponentType<IconProps>; onPress: () => void }[];
  isInBar?: boolean;
  buttonRef?: Ref<ViewElement>;
}
