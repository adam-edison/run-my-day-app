import Ellipsis from 'lucide-react-native/icons/ellipsis';
import { useEffect, useRef } from 'react';
import { Pressable } from 'react-native';

import { Menu } from '../../layout/components/Menu.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import type { ViewElement } from '../../layout/layout.domain';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { TaskViewRowMenuProps } from '../task-view.domain';

export function TaskViewRowMenu({
  name,
  isFocusReturned,
  onRename,
  onDelete,
  onFocusReturned,
}: TaskViewRowMenuProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const menu = useMenuAnchor();
  const buttonRef = useRef<ViewElement>(null);

  useEffect(() => {
    if (isFocusReturned) {
      buttonRef.current?.focus();
      onFocusReturned();
    }
  }, [isFocusReturned, onFocusReturned]);
  const label = `More for ${name}`;
  const actions = [
    { label: 'Rename', onPress: onRename },
    { label: 'Delete', onPress: onDelete },
  ];

  return (
    <>
      <Pressable
        ref={buttonRef}
        role="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        style={styles.button}
        onPress={menu.open}
      >
        <Ellipsis
          aria-hidden
          size={18}
          strokeWidth={iconStrokeWidth}
          color={colors.mutedForeground}
        />
      </Pressable>
      <Menu
        label={label}
        footer={null}
        anchor={menu.anchor}
        isOpen={menu.isOpen}
        onClose={menu.close}
      >
        {actions.map(action => (
          <MenuItem
            key={action.label}
            label={action.label}
            onPress={() => {
              menu.close();
              action.onPress();
            }}
          />
        ))}
      </Menu>
    </>
  );
}

const useStyles = themedStyles(() => ({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    width: 32,
    height: 32,
    borderRadius: radius.pill,
  },
}));
