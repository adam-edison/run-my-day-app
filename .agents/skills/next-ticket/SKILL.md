---
name: next-ticket
description: Work through this repository's tickets one at a time, from choosing a ticket to closing it. Use when the user asks for the next ticket, asks what to build next, or asks to continue the current ticket.
---

# Next ticket

Work on one ticket at a time.

## Step 1: Check for a clean state

Check for uncommitted changes and open pull requests. The second command leaves out Renovate's pull requests, because they wait for the user and do not block a ticket:

```bash
git status --short
```

```bash
gh pr list --state open --search "-author:app/renovate"
```

When either command lists anything, tell the user what it lists, and stop.

Switch to `main` and pull the latest commits. Then look for a ticket with an OpenSpec change:

```bash
openspec list --json
```

When a change has unfinished tasks, go to Step 5 for the change. When every task of a change is complete, go to Step 7 for the change. Otherwise, go to Step 2.

## Step 2: Pick the ticket

Work in the first milestone of this list that has an open ticket: Alpha 0, Alpha 1, Alpha 2, Beta, Release 1.

```bash
gh api "repos/{owner}/{repo}/milestones?state=open"
```

Pick the first open ticket in the build order in the milestone's description. When the description has no build order, use the order of the project board:

```bash
gh project item-list 3 --owner adam-edison --limit 200 --format json
```

Read the ticket and the documents that it links to. Tell the user which ticket is next and what it adds. When the milestone description limits the ticket, such as to its basics, state the limit.

## Step 3: Choose how to plan

Recommend planning with OpenSpec or with a short plan in chat, and give one reason. OpenSpec fits work that adds or changes behavior over several pull requests. A short plan fits a small change.

Wait for the user to choose.

## Step 4: Plan

Ask about each decision that is the user's, one question at a time.

- With OpenSpec, start from the latest `main` on a new branch. Follow the openspec-propose skill. After the user approves the plan, open a pull request with only the plan. Wait for the user to merge the pull request.
- With a short plan, send the plan in chat. List what changes, how it is tested, and the pull requests. Wait for the user's approval.

Before showing a plan that touches sign-in, sessions, limits, or another security control, check the plan against each of these cases, and fix the plan where a case breaks it:

- Two or more requests arrive at the same time.
- Requests arrive at the edge of a time window, such as the end of one window and the start of the next.
- A request has no session, or a session that has ended.
- An outside service fails, answers slowly, or never answers.
- Each scenario in the specs matches the design, and no two scenarios contradict each other.

## Step 5: Build one pull request

Start from the latest `main` on a new branch. Build only the next pull request in the plan. With OpenSpec, follow the openspec-apply-change skill for one task group.

Before writing code for each task, quote in chat each part of the plan that applies to the task. Write no code for the task before the quotes are in chat.

- With OpenSpec, read the change's design and specs again from disk, and quote each decision and scenario that applies. A summary of the conversation does not replace the files.
- With a short plan, quote each item of the approved plan that applies.
- When no part of the plan applies to the task, state that fact.

Before proposing work outside the plan, read the plan again in the same way, and quote in chat each part of the plan that applies to the proposal. When the proposal conflicts with a part of the plan, do not propose it.

Run `npm run check` and each test that the plan lists. Run the finished feature and check that it works.

Open the pull request, with a link to the ticket and the part of the plan that it completes:

```bash
npm run --silent pull-request:open -- --title "<title>" --body "<body>"
```

## Step 6: Handle the review

Follow the pr-comments skill for every comment. Report what was tested and what was not. Never merge. Wait for the user to merge.

## Step 7: Continue or close

When the plan has another pull request, go to Step 5.

When every planned pull request is merged:

- With OpenSpec, start from the latest `main` on a new branch. Follow the openspec-archive-change skill, and open a pull request with the result. Wait for the user to merge the pull request.
- Ask the user for approval to close the ticket. Close the ticket after the approval.

Then go to Step 1.
