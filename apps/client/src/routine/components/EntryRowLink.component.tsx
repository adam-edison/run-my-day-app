import { Link } from 'expo-router';
import ArrowRightLeft from 'lucide-react-native/icons/arrow-right-left';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import SquareCheck from 'lucide-react-native/icons/square-check';
import { Pressable, StyleSheet } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { RowLink } from '../../navigation/components/RowLink.component';
import { OverduePill } from '../../task/components/OverduePill.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth } from '../../theme/theme.domain';
import { toEntryKind } from '../entry-kind.helpers';
import type { EntryRowLinkProps } from '../routine.domain';
import {
  toEntryLabel,
  toEntryLength,
  toEntryName,
  toEntryNote,
  toEntryWarning,
} from '../routine.messages';

const kindIcons = { task: SquareCheck, routine: RefreshCw, view: ArrowRightLeft };

export function EntryRowLink({ entry, onToggle }: EntryRowLinkProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const Icon = kindIcons[toEntryKind(entry)];
  const isQuiet = toEntryNote(entry) !== null;
  const warning = toEntryWarning(entry);
  const contents = (
    <>
      <Icon size={17} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      <ThemedText numberOfLines={2} style={[styles.name, isQuiet && styles.quietName]}>
        {toEntryName(entry)}
      </ThemedText>
      {warning !== null && <OverduePill text={warning} />}
      <ThemedText variant="muted" numberOfLines={1} style={styles.length}>
        {toEntryLength(entry)}
      </ThemedText>
    </>
  );

  if (onToggle !== null) {
    return (
      <Pressable tabIndex={-1} style={styles.link} onPress={onToggle}>
        {contents}
      </Pressable>
    );
  }

  if ('view' in entry) {
    return (
      <Link href={{ pathname: '/tasks', params: { view: entry.view.id } }} asChild>
        <Pressable aria-label={toEntryLabel(entry)} style={StyleSheet.flatten(styles.link)}>
          {contents}
        </Pressable>
      </Link>
    );
  }

  const isTask = 'task' in entry;
  return (
    <RowLink
      pathname={isTask ? '/tasks/[id]' : '/routines/[id]'}
      id={isTask ? entry.task.id : entry.routine.id}
      label={toEntryLabel(entry)}
      isDisabled={false}
      style={styles.link}
    >
      {contents}
    </RowLink>
  );
}

const useStyles = themedStyles(colors => ({
  link: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 5,
    paddingRight: cardPadding,
  },
  name: {
    flex: 1,
    minWidth: 0,
    fontFamily: fontFamily.semibold,
    lineHeight: 20,
    overflowWrap: 'anywhere',
  },
  quietName: { color: colors.mutedForeground },
  length: { flexShrink: 0, paddingLeft: 1, fontSize: 13.5, lineHeight: 18 },
}));
