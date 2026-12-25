import { StyleSheet } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import type { PopoverProps } from '../layout.domain';
import { AnchoredModal } from './AnchoredModal.component';
import { RaisedSurface } from './RaisedSurface.component';

export function Popover({ isOpen, anchor, onClose, children }: PopoverProps) {
  return (
    <AnchoredModal isOpen={isOpen} onClose={onClose}>
      <RaisedSurface
        shape="menu"
        role="tooltip"
        style={[styles.popover, anchor ?? styles.unmeasured]}
      >
        {children}
      </RaisedSurface>
    </AnchoredModal>
  );
}

const styles = StyleSheet.create({
  popover: { position: 'absolute', width: 248, padding: spacing.md },
  unmeasured: { opacity: 0 },
});
