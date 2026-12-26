import { type DimensionValue, Modal, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import { useCloseRequest } from '../hooks/use-close-request.hook';
import { useEdgeScroll } from '../hooks/use-edge-scroll.hook';
import { useFocusReturn } from '../hooks/use-focus-return.hook';
import { cardPadding, type FullPageProps } from '../layout.domain';
import { FullPageHeader } from './FullPageHeader.component';

export function FullPage({
  label,
  title,
  isOpen,
  footer,
  scrollRequest,
  onBack,
  onShow,
  onClose,
  children,
}: FullPageProps) {
  const styles = useStyles();
  const { top, bottom } = useSafeAreaInsets();
  const onRequestClose = useCloseRequest(isOpen, onClose);
  const returnFocus = useFocusReturn(isOpen);
  const scrollRef = useEdgeScroll(scrollRequest);

  return (
    <Modal
      transparent
      animationType="none"
      visible={isOpen}
      onShow={onShow}
      onDismiss={returnFocus}
      onRequestClose={onRequestClose}
    >
      <View role="dialog" aria-label={label} aria-modal style={[styles.page, { paddingTop: top }]}>
        <FullPageHeader title={title} onBack={onBack} onClose={onClose} />
        <ScrollView
          ref={scrollRef}
          style={styles.body}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: footerPadding + bottom }]}>
          <View style={styles.column}>{footer}</View>
        </View>
      </View>
    </Modal>
  );
}

const pageHeight: DimensionValue = Platform.OS === 'web' ? ('100dvh' as DimensionValue) : '100%';

const columnWidth = 640;

const footerPadding = 10;

const useStyles = themedStyles(colors => ({
  page: { width: '100%', height: pageHeight, backgroundColor: colors.background },
  body: { flex: 1, minHeight: 0, backgroundColor: colors.card },
  content: {
    width: '100%',
    maxWidth: columnWidth,
    alignSelf: 'center',
    paddingTop: spacing.sm,
  },
  column: { width: '100%', maxWidth: columnWidth, alignSelf: 'center' },
  footer: {
    paddingTop: spacing.sm,
    paddingHorizontal: cardPadding,
    borderTopWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
}));
