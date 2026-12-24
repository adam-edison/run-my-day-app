---
name: review
description: Review a branch once with a fresh subagent that did not write the change. Use in the open-pull-request skill, after the verify-ticket skill passes and before the pull request is opened.
---

# Review

1. Start one fresh subagent. Give the subagent the branch name, the ticket number, and the command `git diff origin/main...HEAD`. Do not give the subagent your own view of the change.
2. The subagent reads the whole diff once and answers these six questions:
   1. Is the change correct for the real system, including the database and each library that the change uses?
   2. Does every function need to exist?
   3. Is every mechanism in the module where it belongs?
   4. Does every example in `docs/domain-model` that the change touches have a test?
   5. Is the text that users read clear?
   6. Does the diff change only what the ticket's scope lists, read with `tickets show <number>` of the `github` skill?
3. The subagent reports all findings in one report. Each finding gives the file, the line, the problem, and the fix.
4. Fix each finding once. When a finding is wrong, tell the developer why the finding is wrong, and do not change the code for that finding.
5. Do not start a second review. No review round rewords text that an earlier round wrote.
