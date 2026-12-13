import X from 'lucide-react-native/icons/x';
import { type RefObject, useRef } from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import { useEscapeKey } from '../hooks/use-escape-key.hook';
import { useOutsidePress } from '../hooks/use-outside-press.hook';
import type { SheetProps, ViewElement } from '../layout.domain';

export function Sheet({ title, closeLabel, anchorRef, onClose, children }: SheetProps) {
  const styles = useStyles();
  const sheetRef = useRef<ViewElement>(null);
  const { height } = useWindowDimensions();
  useEscapeKey(true, onClose);
  useOutsidePress([sheetRef, anchorRef], onClose);

  return (
    <View
      ref={sheetRef}
      role="group"
      aria-label={title}
      style={styles.sheet}
      onLayout={() => requestAnimationFrame(() => showAnchorAtTop(anchorRef))}
    >
      <View style={styles.header}>
        <ThemedText variant="label" style={styles.title}>
          {title}
        </ThemedText>
        <IconButton label={closeLabel} icon={X} onPress={onClose} />
      </View>
      <ScrollView style={{ maxHeight: height * 0.6 }} keyboardShouldPersistTaps="handled">
        <View style={styles.content}>{children}</View>
      </ScrollView>
    </View>
  );
}

function showAnchorAtTop(anchorRef: RefObject<ViewElement | null>): void {
  const anchor = anchorRef.current;

  if (Platform.OS === 'web' && anchor instanceof globalThis.HTMLElement) {
    anchor.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
}

const useStyles = themedStyles(colors => ({
  sheet: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    backgroundColor: colors.popover,
    boxShadow: colors.cardShadow,
  },
  header: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1 },
  content: { gap: spacing.md },
}));
