import { Link } from 'expo-router';
import Sunrise from 'lucide-react-native/icons/sunrise';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useScreenSizes } from '../../theme/hooks/use-screen-sizes.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import type { AuthenticationLayoutProps } from './authentication-layout.domain';

export function AuthenticationLayout({
  title,
  children,
  alternateRoute,
  isSending,
}: AuthenticationLayoutProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const sizes = useScreenSizes();

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.brandRow}>
          <Sunrise size={sizes.brandIcon} color={colors.foreground} aria-hidden />
          <ThemedText style={styles.brand}>Run My Day</ThemedText>
        </View>
        <View role="form" aria-label={title} style={styles.form}>
          <ThemedText role="heading" style={styles.title}>
            {title}
          </ThemedText>
          {children}
        </View>
        <ThemedText variant="muted">
          {`${alternateRoute.prompt} `}
          {isSending ? (
            <ThemedText role="link" aria-disabled style={styles.disabledLink}>
              {alternateRoute.label}
            </ThemedText>
          ) : (
            <Link href={alternateRoute.href} style={styles.link}>
              {alternateRoute.label}
            </Link>
          )}
        </ThemedText>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = themedStyles((colors, sizes) => ({
  screen: { flex: 1 },
  content: { alignItems: 'center', gap: 20, paddingHorizontal: 22, paddingVertical: 26 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  brand: { fontFamily: fontFamily.semibold, fontSize: sizes.brand, letterSpacing: -0.25 },
  form: { width: '100%', maxWidth: 420, gap: spacing.md },
  title: {
    fontFamily: fontFamily.semibold,
    fontSize: sizes.authenticationTitle,
    letterSpacing: -0.6,
  },
  link: {
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.body,
    textDecorationLine: 'underline',
  },
  disabledLink: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.semibold,
    textDecorationLine: 'underline',
  },
}));
