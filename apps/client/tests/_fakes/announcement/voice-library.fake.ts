export class VoiceLibraryFake {
  readonly devices: string[] = [];

  readonly from_pretrained = async (_modelFolder: string, { device }: { device: string }) => {
    this.devices.push(device);
    return this;
  };

  async generate() {
    return { audio: new Float32Array(1), sampling_rate: 24_000 };
  }
}
