import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { RowListItem } from '../../layout/components/RowListItem.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import { BraveSettingAddress } from './BraveSettingAddress.component';

export function BraveSettingScreen() {
  const styles = useStyles();

  return (
    <View style={styles.screen}>
      <View style={styles.bar}>
        <ThemedText variant="muted" style={styles.parentName}>
          Settings › Music library
        </ThemedText>
        <ThemedText role="heading" aria-level={1} variant="sectionTitle">
          Music folders in Brave
        </ThemedText>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View role="list" aria-label="Steps">
          <Step number={1}>
            <ThemedText style={styles.text}>
              Copy this address, and paste it into Brave&apos;s address bar.
            </ThemedText>
            <BraveSettingAddress />
          </Step>
          <Step number={2}>
            <ThemedText style={styles.text}>
              Next to <Strong>File System Access API</Strong>, choose <Strong>Enabled</Strong>.
            </ThemedText>
          </Step>
          <Step number={3}>
            <ThemedText style={styles.text}>
              Press <Strong>Relaunch</Strong> at the bottom of the window. Brave closes and opens
              again.
            </ThemedText>
          </Step>
          <Step number={4}>
            <ThemedText style={styles.text}>
              Go back to Settings in Run My Day, and add your music folder.
            </ThemedText>
          </Step>
        </View>
        <ThemedText variant="muted" style={styles.note}>
          This setting covers every website. Brave still asks you before a site can read a folder.
        </ThemedText>
      </ScrollView>
    </View>
  );
}

function Step({ number, children }: { number: number; children: ReactNode }) {
  const styles = useStyles();

  return (
    <RowListItem index={number - 1} style={styles.step}>
      <ThemedText variant="muted" style={[styles.text, styles.number]}>
        {number}
      </ThemedText>
      <View style={styles.stepContent}>{children}</View>
    </RowListItem>
  );
}

function Strong({ children }: { children: string }) {
  const styles = useStyles();
  return <ThemedText style={styles.strong}>{children}</ThemedText>;
}

const useStyles = themedStyles(colors => ({
  screen: { flex: 1, backgroundColor: colors.card },
  bar: {
    height: 48,
    justifyContent: 'center',
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  parentName: { fontFamily: fontFamily.medium, fontSize: 12, lineHeight: 14 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  step: { flexDirection: 'row', gap: 12, paddingVertical: 12 },
  stepContent: { flex: 1, minWidth: 0, gap: 8 },
  text: { lineHeight: 21 },
  number: { fontFamily: fontFamily.semibold, fontVariant: ['tabular-nums'] },
  strong: { fontFamily: fontFamily.semibold },
  note: { padding: cardPadding, fontSize: fontSize.label, lineHeight: 20 },
}));
