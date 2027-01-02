import { Link } from 'expo-router';
import Sunrise from 'lucide-react-native/icons/sunrise';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, spacing } from '../../theme/theme.domain';
import { useLinkedInvitationCode } from '../hooks/use-linked-invitation-code.hook';
import type { AuthenticationLayoutProps } from './authentication-layout.domain';

export function AuthenticationLayout({
  title,
  children,
  alternateRoute,
  isSending,
  isLong = false,
}: AuthenticationLayoutProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const code = useLinkedInvitationCode();
  const alternateHref = { pathname: alternateRoute.pathname, params: { code } };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, isLong && styles.longContent]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandRow}>
          <Sunrise size={27} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
          <ThemedText style={styles.brand}>Run My Day</ThemedText>
        </View>
        <View role="form" aria-label={title} style={styles.form}>
          <ThemedText role="heading" style={styles.title}>
            {title}
          </ThemedText>
          {children}
        </View>
        <ThemedText variant="muted" style={styles.alternate}>
          {`${alternateRoute.prompt} `}
          {isSending ? (
            <ThemedText role="link" aria-disabled style={styles.disabledLink}>
              {alternateRoute.label}
            </ThemedText>
          ) : (
            <Link href={alternateHref} style={styles.link}>
              {alternateRoute.label}
            </Link>
          )}
        </ThemedText>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = themedStyles(colors => ({
  screen: { flex: 1 },
  content: { alignItems: 'center', paddingTop: 74, paddingHorizontal: 22, paddingBottom: 16 },
  longContent: { paddingTop: 26 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  brand: { fontFamily: fontFamily.semibold, fontSize: 21, lineHeight: 27 },
  form: { width: '100%', maxWidth: 420, gap: spacing.md, marginTop: 24 },
  title: { fontFamily: fontFamily.semibold, fontSize: 24, lineHeight: 30 },
  alternate: { marginTop: 16, textAlign: 'center', fontSize: fontSize.label },
  link: {
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    textDecorationLine: 'underline',
  },
  disabledLink: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    textDecorationLine: 'underline',
  },
}));
