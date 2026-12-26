import type { MediaButtons, SaveMediaButtonRequest } from '@run-my-day/core/media-buttons';
import type { MediaButtonsApiInterface } from '@run-my-day/core/media-buttons-screen';

import type {
  DeviceDataInterface,
  DeviceLoaderInterface,
  DeviceMediaButtonsInput,
  MediaButtonsServerInterface,
} from '../device-data.domain';

export class DeviceMediaButtonsClient implements MediaButtonsApiInterface {
  private readonly deviceData: DeviceDataInterface;
  private readonly deviceLoader: DeviceLoaderInterface;
  private readonly serverApi: MediaButtonsServerInterface;

  constructor({ deviceData, deviceLoader, serverApi }: DeviceMediaButtonsInput) {
    this.deviceData = deviceData;
    this.deviceLoader = deviceLoader;
    this.serverApi = serverApi;
  }

  async readMediaButtons(signal: AbortSignal): Promise<MediaButtons> {
    const { store } = await this.deviceLoader.whenCopied(signal);
    return store.readMediaButtons();
  }

  async saveMediaButton(
    request: SaveMediaButtonRequest,
    signal: AbortSignal
  ): Promise<MediaButtons> {
    const buttons = await this.serverApi.saveMediaButton(request, signal);
    const { store } = await this.deviceLoader.whenOpen();
    store.saveMediaButtons(buttons);
    this.deviceData.notify('mediaButtonsSaved');
    return buttons;
  }
}
