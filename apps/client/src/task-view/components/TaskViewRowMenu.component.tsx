import Ellipsis from 'lucide-react-native/icons/ellipsis';
import { Pressable } from 'react-native';

import { Menu } from '../../layout/components/Menu.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { TaskViewRowMenuProps } from '../task-view.domain';

export function TaskViewRowMenu({ name, onRename, onDelete }: TaskViewRowMenuProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const menu = useMenuAnchor();
  const label = `More for ${name}`;

  return (
    <>
      <Pressable
        role="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        style={styles.button}
        onPress={menu.open}
      >
        <Ellipsis
          size={18}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      </Pressable>
      <Menu
        label={label}
        isOpen={menu.isOpen}
        anchor={menu.anchor}
        footer={null}
        onClose={menu.close}
      >
        <MenuItem
          label="Rename"
          onPress={() => {
            menu.close();
            onRename();
          }}
        />
        <MenuItem
          label="Delete"
          onPress={() => {
            menu.close();
            onDelete();
          }}
        />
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
