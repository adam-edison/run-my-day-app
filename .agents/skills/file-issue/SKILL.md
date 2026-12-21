---
name: file-issue
description: File a GitHub issue of this repository in the standard format, with a milestone, area labels, and a place in the build order. Use whenever the developer asks to file, open, or create an issue or a ticket, or when another skill files one.
---

# File an issue

File nothing until the developer approves the draft.

## 1. Draft the issue

Write the title as one plain sentence that says what the change does. Write the body in this form:

```markdown
## Description

What is needed and why, in a few plain sentences.

## Acceptance Criteria

- [ ] One result that someone can check.
```

- Mark each requirement that the developer did not state with `[assumption]`.
- Leave out the implementation plan. The plan-ticket skill adds it when work on the issue starts.
- The repository is public, so leave out secrets and local network addresses.

## 2. Suggest a milestone

Read the open milestones, and choose the one whose description fits the issue:

```bash
gh api "repos/{owner}/{repo}/milestones" --jq '.[] | {title, description}'
```

## 3. Suggest the area labels

The `area: ` labels name the parts of the app, and the work outside it, that a ticket changes. The harness compares them to pick tickets that do not overlap. Read the labels and what each one covers:

```bash
gh label list --search "area:" --limit 100 --json name,description --jq '.[] | select(.name | startswith("area: ")) | "\(.name) | \(.description)"'
```

Compare each label's description with the whole draft, every acceptance criterion included. Choose every area that any part of the issue changes, and at least one. A small part counts too, such as an event that the activity log records, a new setting, or a decision record. The issue's own new tests do not count as a change to `area: tests`.

An issue that changes every screen gets every `area: ` label whose description does not start with "Outside the app". It also gets each "Outside the app" label that it changes.

## 4. Suggest a place in the build order

The order of the "Run My Day build order" project is the order in which tickets are built. Read its open tickets in order:

```bash
gh project item-list 4 --owner adam-edison --limit 2000 --format json --jq '.items[] | select(.status != "Done") | "\(.content.number) | \(.status) | \(.milestone.title) | \(.content.title)"'
```

Choose the open ticket that the new issue goes after. Put it behind the tickets it depends on, and among the tickets of the same milestone and feature.

## 5. Ask for approval

Show the developer the title, the body, the milestone, the area labels, and the place, such as "after #123, Add a search field". Give the reason for the place in one sentence. Ask for approval, and wait. After a change from the developer, show the draft again.

## 6. File the issue

1. Write the approved body to `working-files/issue.md`, and create the issue, with one `--label` for each approved area. The command prints its address.

   ```bash
   gh issue create --title "<title>" --body-file working-files/issue.md --milestone "<milestone>" --label "area: <name>"
   ```

2. Add the issue to the project. The command prints the item id.

   ```bash
   gh project item-add 4 --owner adam-edison --url <issue address> --format json --jq .id
   ```

3. Set its status to Todo:

   ```bash
   gh project item-edit --project-id PVT_kwHOAO7hjM4BvTw9 --id <item id> --field-id PVTSSF_lAHOAO7hjM4BvTw9zhtUd30 --single-select-option-id f75ad846
   ```

4. Find the item id of the ticket it goes after:

   ```bash
   gh project item-list 4 --owner adam-edison --limit 2000 --format json --jq '.items[] | select(.content.number == <number>) | .id'
   ```

5. Move the new issue to the approved place:

   ```bash
   gh api graphql -f query='mutation($item: ID!, $after: ID!) { updateProjectV2ItemPosition(input: {projectId: "PVT_kwHOAO7hjM4BvTw9", itemId: $item, afterId: $after}) { clientMutationId } }' -f item=<item id> -f after=<id of the item before>
   ```

6. Give the developer the issue address.
