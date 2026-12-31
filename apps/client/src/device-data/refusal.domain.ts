import type { DeviceDataInterface } from './device-data.domain';

export interface RefusalRead {
  deviceData: DeviceDataInterface;
  itemId: string;
  signal: AbortSignal;
  onRefusal: (refusal: string) => void;
}

export interface SaveRefusalInput<Rejection extends string> {
  itemId: string;
  isOpen: boolean;
  isRejection: (refusal: string) => refusal is Rejection;
  send: (event: { type: 'saveRefused'; rejection: Rejection }) => void;
}
