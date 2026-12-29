export class VoiceLibraryFake {
  readonly devices: string[] = [];

  constructor(private readonly failingDevice: string) {}

  readonly from_pretrained = async (_modelFolder: string, { device }: { device: string }) => {
    this.devices.push(device);

    if (device === this.failingDevice) {
      throw new Error('The device cannot run the voice');
    }

    return this;
  };

  async generate() {
    return { audio: new Float32Array(1), sampling_rate: 24_000 };
  }
}
