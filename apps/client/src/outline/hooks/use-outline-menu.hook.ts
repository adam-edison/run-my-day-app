import ListTree from 'lucide-react-native/icons/list-tree';
import { useState } from 'react';

import type { OutlineMenu } from '../outline.domain';
import { outlineMessages } from '../outline.messages';

export function useOutlineMenu(): OutlineMenu {
  const [isOpen, setIsOpen] = useState(false);

  return {
    isOpen,
    menuItem: { label: outlineMessages.open, icon: ListTree, onPress: () => setIsOpen(true) },
    close: () => setIsOpen(false),
  };
}
