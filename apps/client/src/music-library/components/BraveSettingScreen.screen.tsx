import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import { BraveSettingAddress } from './BraveSettingAddress.component';

const pageWidth = 560;
const numberSize = 28;

export function BraveSettingScreen() {
  const styles = useStyles();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <ThemedText role="heading" aria-level={1} variant="pageTitle">
        Music folders in Brave
      </ThemedText>
      <Card>
        <View role="list" aria-label="Steps" style={styles.steps}>
          <Step number={1}>
            <ThemedText>Copy this address, and paste it into Brave&apos;s address bar.</ThemedText>
            <BraveSettingAddress />
          </Step>
          <Step number={2}>
            <ThemedText>
              Next to <Strong>File System Access API</Strong>, choose <Strong>Enabled</Strong>.
            </ThemedText>
          </Step>
          <Step number={3}>
            <ThemedText>
              Press <Strong>Relaunch</Strong> at the bottom of the window. Brave closes and opens
              again.
            </ThemedText>
          </Step>
          <Step number={4}>
            <ThemedText>Go back to Settings in Run My Day, and add your music folder.</ThemedText>
          </Step>
        </View>
        <ThemedText variant="muted">
          This setting covers every website. Brave still asks you before a site can read a folder.
        </ThemedText>
      </Card>
    </ScrollView>
  );
}

function Step({ number, children }: { number: number; children: ReactNode }) {
  const styles = useStyles();

  return (
    <View role="listitem" style={styles.step}>
      <View style={styles.number}>
        <ThemedText style={styles.numberText}>{number}</ThemedText>
      </View>
      <View style={styles.stepContent}>{children}</View>
    </View>
  );
}

function Strong({ children }: { children: string }) {
  const styles = useStyles();
  return <ThemedText style={styles.strong}>{children}</ThemedText>;
}

const useStyles = themedStyles(colors => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    width: '100%',
    maxWidth: pageWidth,
    alignSelf: 'center',
    gap: spacing.xxl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxxl,
  },
  steps: { gap: spacing.xl },
  step: { flexDirection: 'row', gap: spacing.md },
  number: {
    alignItems: 'center',
    justifyContent: 'center',
    width: numberSize,
    height: numberSize,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  numberText: {
    color: colors.accentForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
  },
  stepContent: { flex: 1, minWidth: 0, gap: spacing.md, paddingTop: spacing.xs },
  strong: { fontFamily: fontFamily.semibold },
}));
