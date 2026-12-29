import type { PageReturnInterface } from '../page-return.domain';

export class PageReturnClient implements PageReturnInterface {
  start(): () => void {
    return () => undefined;
  }
}
