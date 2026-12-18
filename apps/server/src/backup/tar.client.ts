import type { ChildProcessClientInterface } from '../child-process/child-process.domain';
import type { ArchiveClientInterface, ArchiveCreation, ArchiveExtraction } from './backup.domain';

export class TarClient implements ArchiveClientInterface {
  private readonly childProcessClient: ChildProcessClientInterface;

  constructor({ childProcessClient }: { childProcessClient: ChildProcessClientInterface }) {
    this.childProcessClient = childProcessClient;
  }

  createArchive({ folder, names, archivePath }: ArchiveCreation): void {
    const commandArgs = ['-cf', archivePath, '-C', folder, ...names];
    this.childProcessClient.run({ command: 'tar', commandArgs });
  }

  extractArchive({ archivePath, folder }: ArchiveExtraction): void {
    const commandArgs = ['-xf', archivePath, '-C', folder];
    this.childProcessClient.run({ command: 'tar', commandArgs });
  }
}
