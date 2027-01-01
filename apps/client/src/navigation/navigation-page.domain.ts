import type { ComponentType } from 'react';

import type { IconProps } from '../form/form.domain';

export interface NavigationPage {
  name: string;
  path:
    | '/'
    | '/schedule'
    | '/routines'
    | '/blocks'
    | '/tasks'
    | '/history'
    | '/library'
    | '/playlists'
    | '/sounds';
  icon: ComponentType<IconProps>;
}
