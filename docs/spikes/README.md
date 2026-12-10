# Spikes

A spike is a minimal proof of concept that tests one Proposed decision record. The decision record becomes Accepted only after its spike passes.

- Each spike is built with the least code that answers its question.
- Spike code gets no code review. Only the results are tested by hand.
- Each spike stays on its own branch, `spike/dr-00NN-<name>`, pushed and never merged.
- Each spike has a test sheet in this folder, `dr-00NN-<name>.md`, with the setup, the manual test steps, the pass condition, and the results.
- The test sheet opens the spike branch in its own folder next to the repository, with `git worktree add`, so the sheet on main stays open during the test.
- After the results are recorded, the test sheet gets a Conclusion section that explains in plain words what the test proved and why it matters.
- The decision record's Consequences get the findings that change how the real app is built.
- The tested commit is tagged `spike/dr-00NN-tested`, and the decision record names that tag.
