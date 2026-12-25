import { FULL_PAGE, type GitHub } from './github-client';
import type { Comment } from './github.domain';
import { explainMissing } from './github.error';

export interface Review extends Comment {
  state: string;
}

export async function listReviews(github: GitHub, number: number): Promise<Review[]> {
  const { octokit, settings } = github;
  const reviews = await explainMissing(
    `pull request #${number}`,
    octokit.paginate(octokit.rest.pulls.listReviews, {
      ...settings.repository,
      ...FULL_PAGE,
      pull_number: number,
    })
  );
  return reviews.map(review => ({
    id: Number(review.id),
    author: review.user?.login ?? '',
    postedAt: review.submitted_at ?? '',
    url: review.html_url,
    body: review.body,
    state: review.state.toLowerCase().replaceAll('_', ' '),
  }));
}
