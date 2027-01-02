import { describe, expect, it } from 'vitest';

import { toNextSlide } from '../../src/task/page-slide.helpers';

describe('the page slide that keeps a dragged row under the finger', () => {
  it('goes from the place of the page to the place below the opened spaces', () => {
    const resting = { target: 0, slide: 0 };

    expect(toNextSlide(resting, 200, 69)).toEqual({ target: 269, slide: -69 });
  });

  it('goes back to where the page was when you let go halfway through the slide', () => {
    const halfway = { target: 269, slide: -54 };

    expect(toNextSlide(halfway, 215, -69)).toEqual({ target: 200, slide: 15 });
  });
});
