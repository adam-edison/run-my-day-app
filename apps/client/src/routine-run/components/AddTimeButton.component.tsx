import ChevronDown from 'lucide-react-native/icons/chevron-down';
import Plus from 'lucide-react-native/icons/plus';
import Timer from 'lucide-react-native/icons/timer';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Menu } from '../../layout/components/Menu.component';
import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { AddTimeButtonProps } from '../routine-run.domain';
import { RunLengthDialog } from './RunLengthDialog.component';

const SECONDS_PER_MINUTE = 60;
const MENU_MINUTES = [2, 5, 10, 15];

export function AddTimeButton({ currentIndex = 0, stepTitle, onExtend }: AddTimeButtonProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const menu = useMenuAnchor();
  const [menuIndex, setMenuIndex] = useState<number | null>(null);
  const [lengthIndex, setLengthIndex] = useState<number | null>(null);
  const target = stepTitle === undefined ? '' : ` to ${stepTitle}`;
  const isMenuOpen = menu.isOpen && menuIndex === currentIndex;

  return (
    <>
      <View style={styles.buttons}>
        <Pressable
          role="button"
          aria-label={`Add 1 min${target}`}
          style={styles.minute}
          onPress={() => onExtend(SECONDS_PER_MINUTE)}
        >
          <Plus size={16} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
          <Text style={styles.minuteText}>1 min</Text>
        </Pressable>
        <Pressable
          role="button"
          aria-label={`Add more time${target}`}
          aria-haspopup="menu"
          aria-expanded={isMenuOpen}
          style={styles.more}
          onPress={event => {
            setMenuIndex(currentIndex);
            menu.open(event);
          }}
        >
          <ChevronDown
            size={17}
            color={colors.foreground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        </Pressable>
      </View>
      <Menu
        label="Add more time"
        isOpen={isMenuOpen}
        anchor={menu.anchor}
        footer={null}
        onClose={menu.close}
      >
        {MENU_MINUTES.map(minutes => (
          <MenuItem
            key={minutes}
            label={`${minutes} min`}
            leading={<MenuIcon icon={Plus} />}
            onPress={() => {
              menu.close();
              onExtend(minutes * SECONDS_PER_MINUTE);
            }}
          />
        ))}
        <MenuItem
          label="Another time"
          leading={<MenuIcon icon={Timer} />}
          onPress={() => {
            menu.close();
            setLengthIndex(currentIndex);
          }}
        />
      </Menu>
      <RunLengthDialog
        title="Add more time"
        chooseLabel="Add"
        isOpen={lengthIndex === currentIndex}
        onChoose={addedSeconds => {
          setLengthIndex(null);
          onExtend(addedSeconds);
        }}
        onClose={() => setLengthIndex(null)}
      />
    </>
  );
}

const useStyles = themedStyles((colors, sizes) => ({
  buttons: {
    flexDirection: 'row',
    minHeight: sizes.buttonHeight,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.base,
  },
  minute: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  minuteText: {
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.button,
  },
  more: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 42,
    borderLeftWidth: 1,
    borderColor: colors.input,
  },
}));
