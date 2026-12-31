import type { AnnouncementVolumes } from '@run-my-day/core/announcement';
import type { PropsWithChildren } from 'react';

import type { DeviceDataInterface, DeviceLoaderInterface } from '../device-data/device-data.domain';

export interface AnnouncementVolumeApiInterface {
  readVolumes(): Promise<AnnouncementVolumes>;
  saveVolumes(change: Partial<AnnouncementVolumes>): Promise<void>;
}

export interface TestSentence {
  type: 'testSentence';
  address: string;
}

export interface VolumeRowProps extends PropsWithChildren {
  label: string;
  sliderLabel: string;
  volume: number;
  onChange: (volume: number) => void;
}

export interface DeviceAnnouncementVolumeClientInput {
  deviceData: DeviceDataInterface;
  deviceLoader: DeviceLoaderInterface;
}
