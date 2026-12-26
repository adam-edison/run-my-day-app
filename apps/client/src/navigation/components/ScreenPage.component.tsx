import { ScrollView, View } from 'react-native';

import { pageColumn } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { ScreenPageProps } from '../navigation.domain';

export function ScreenPage({ hasList, isWide, isOnPageColor, children }: ScreenPageProps) {
  const styles = useStyles();
  const columnStyle = [styles.column, isWide && styles.wideColumn];

  if (hasList) {
    return <View style={[styles.page, columnStyle]}>{children}</View>;
  }

  return (
    <ScrollView
      style={[styles.page, isOnPageColor && styles.pageColor]}
      contentContainerStyle={[styles.content, isOnPageColor && styles.fullContent]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={columnStyle}>{children}</View>
    </ScrollView>
  );
}

const useStyles = themedStyles(colors => ({
  page: { flex: 1, minHeight: 0, backgroundColor: colors.card },
  pageColor: { backgroundColor: colors.background },
  content: { flexGrow: 1, paddingBottom: 24 },
  fullContent: { paddingBottom: 0 },
  column: pageColumn,
  wideColumn: { maxWidth: 1000 },
}));
