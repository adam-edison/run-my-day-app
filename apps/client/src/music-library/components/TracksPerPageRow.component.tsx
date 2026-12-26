import { toTracksPerPage, tracksPerPageChoices } from '@run-my-day/core/library-screen';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ListMusic from 'lucide-react-native/icons/list-music';
import { Pressable, StyleSheet } from 'react-native';

import { ChoiceMenu } from '../../form/components/ChoiceMenu.component';
import type { Choice } from '../../form/form.domain';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import { useTracksPerPage } from '../hooks/use-tracks-per-page.hook';
import { MusicSettingRow } from './MusicSettingRow.component';

const label = 'Tracks per page';

const choices: Choice[] = tracksPerPageChoices.map(choice => ({
  value: String(choice),
  label: `${choice} per page`,
}));

export function TracksPerPageRow() {
  const { mutedForeground } = useThemeColors();
  const menu = useMenuAnchor();
  const { tracksPerPage, chooseTracksPerPage } = useTracksPerPage();

  return (
    <>
      <Pressable
        role="button"
        aria-label={`${label}, ${tracksPerPage}`}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        onPress={menu.open}
      >
        <MusicSettingRow icon={ListMusic} label={label}>
          <ThemedText variant="muted" style={styles.count}>
            {tracksPerPage}
          </ThemedText>
          <ChevronDown
            size={16}
            color={mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        </MusicSettingRow>
      </Pressable>
      <ChoiceMenu
        label={label}
        menu={menu}
        choices={choices}
        selectedValue={String(tracksPerPage)}
        onChoose={value => {
          const chosen = toTracksPerPage(value);
          chooseTracksPerPage(chosen);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  count: { fontSize: fontSize.label, fontVariant: ['tabular-nums'] },
});
