import ArrowLeft from 'lucide-react-native/icons/arrow-left';

import { IconButton } from '../../form/components/IconButton.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useGoBack } from '../hooks/use-go-back.hook';
import type { BackButtonProps } from '../navigation.domain';

export function BackButton({ fallback = '/', onBack, end = null }: BackButtonProps) {
  const goBackOr = useGoBack();
  const goBack = onBack ?? (() => goBackOr(fallback));
  useScreenHeaderActions({
    start: <IconButton label="Back" icon={ArrowLeft} isInBar onPress={goBack} />,
    end,
  });

  return null;
}
