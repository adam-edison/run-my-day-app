import { toLabelRows } from '@run-my-day/core/label';
import Folder from 'lucide-react-native/icons/folder';
import Tag from 'lucide-react-native/icons/tag';

import { SettingsLink } from '../../navigation/components/SettingsLink.component';
import { useLabels } from '../hooks/use-labels.hook';
import type { LabelsLinkProps } from '../label.domain';
import { LABEL_KIND_TEXTS } from '../label.messages';

const links = {
  category: { href: '/settings/categories', icon: Folder },
  tag: { href: '/settings/tags', icon: Tag },
} as const;

export function LabelsLink({ index, kind }: LabelsLinkProps) {
  const { phase, labels } = useLabels();
  const { length } = toLabelRows({ labels, kind, collapsedIds: [] });
  const isLoaded = phase === 'ready' || phase === 'refreshing';

  return (
    <SettingsLink
      index={index}
      {...links[kind]}
      name={LABEL_KIND_TEXTS[kind].title}
      value={isLoaded ? `${length}` : ''}
    />
  );
}
