import type { ChildProcessClientInterface } from '../child-process/child-process.domain';
import type { AgeClientInterface, Decryption, Encryption } from './backup.domain';

export class AgeClient implements AgeClientInterface {
  private readonly childProcessClient: ChildProcessClientInterface;

  constructor({ childProcessClient }: { childProcessClient: ChildProcessClientInterface }) {
    this.childProcessClient = childProcessClient;
  }

  encrypt({ publicKey, inputPath, outputPath }: Encryption): void {
    const commandArgs = ['-r', publicKey, '-o', outputPath, inputPath];
    this.childProcessClient.run({ command: 'age', commandArgs });
  }

  decrypt({ privateKey, encryptedPath, outputPath }: Decryption): void {
    const commandArgs = ['--decrypt', '--identity', '-', '--output', outputPath, encryptedPath];
    this.childProcessClient.run({ command: 'age', commandArgs, input: privateKey });
  }
}
