import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import X from 'lucide-react-native/icons/x';
import { type ComponentRef, useEffect, useRef } from 'react';
import { View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import { cardPadding, type FullPageHeaderProps } from '../layout.domain';

export function FullPageHeader({ title, onBack, onClose }: FullPageHeaderProps) {
  const styles = useStyles();
  const backRef = useRef<ComponentRef<typeof View>>(null);
  const hasBack = onBack !== undefined;

  useEffect(() => {
    if (hasBack) {
      backRef.current?.focus();
    }
  }, [hasBack]);

  return (
    <View style={styles.header}>
      {hasBack && (
        <IconButton ref={backRef} label="Back" icon={ArrowLeft} isInBar onPress={onBack} />
      )}
      <ThemedText
        role="heading"
        numberOfLines={1}
        style={[styles.title, !hasBack && styles.titleInset]}
      >
        {title}
      </ThemedText>
      <IconButton label="Close" icon={X} isInBar onPress={onClose} />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    paddingRight: 3,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  title: {
    flex: 1,
    minWidth: 0,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.cardTitle,
    lineHeight: 21,
  },
  titleInset: { paddingLeft: cardPadding },
}));
