import { useEffect, useRef } from 'react';

import { RowMenu } from '../../layout/components/RowMenu.component';
import type { ViewElement } from '../../layout/layout.domain';
import type { TaskViewRowMenuProps } from '../task-view.domain';

export function TaskViewRowMenu({
  name,
  isFocusReturned,
  onRename,
  onDelete,
  onFocusReturned,
}: TaskViewRowMenuProps) {
  const buttonRef = useRef<ViewElement>(null);

  useEffect(() => {
    if (isFocusReturned) {
      buttonRef.current?.focus();
      onFocusReturned();
    }
  }, [isFocusReturned, onFocusReturned]);
  const actions = [
    { label: 'Rename', onPress: onRename },
    { label: 'Delete', onPress: onDelete },
  ];

  return <RowMenu name={name} actions={actions} buttonRef={buttonRef} />;
}
