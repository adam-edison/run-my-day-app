import type { Ref } from 'react';

import type { ViewElement } from './layout.domain';

export interface RowMenuProps {
  name: string;
  actions: { label: string; onPress: () => void }[];
  isInBar?: boolean;
  buttonRef?: Ref<ViewElement>;
}
