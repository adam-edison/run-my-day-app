# Domain Model Review

Every item left to decide before the domain model is complete. Each item comes from comparing the domain model with the earlier prototype spec and the kivaro tickets. Remove an item once it is decided and written into the domain model, captured-for-later, or dropped.

Sources:

- **F** = `~/repositories/_archived/prototype-run-my-day-deprecated/bdd/FEATURES.md`, with line number
- **D** = the prototype's `bdd/DEFAULTS.md`
- **KIV** = a ticket in `~/repositories/kivaro/backlog/tasks/`
- **DM** = `docs/domain-model.md`

Kinds:

- **CONFLICT**: a source says something different from the domain model
- **MISSING**: a source settled a rule that the domain model does not have
- **OPEN**: no source settles it

## 1. How steps advance and when a task completes




## 5. Pause


## 6. Nagging, warnings, and announcements


## 7. Prompts and metrics on done





## 12. View limits


## 13. Routine entries that cannot run


## 14. Calendar changes during a run


## 15. Manual mode and on-demand runs


## 16. Day boundary and downtime


## 17. Estimates and history


## 18. Progressions, habits, and goals


## 19. Recurring tasks and projects


## 20. Other


## 21. Loops


## 22. Remaining list items not yet reviewed

- [ ] **OPEN: guidance channels.** The Guidance section says guidance comes through your choice of voice, sound cues, music cues, vibration, notifications, or silence. Only voice announcements and start sounds are defined. To decide: what vibration and notifications do, and how you choose among the channels. Music cues are kept and are decided together with background music.
- [ ] **OPEN: interval metrics.** A third kind of metric, next to count and balance. Each entry has a start and an end, and its duration is computed from them. Conditions, habits, and goals can use the average start time, the average end time, or the average duration over a window, day to day or week over week. Examples: sleep, from bedtime to waking; fasting, from the last meal to the first meal; naps; deep work sessions.
- [ ] **OPEN: custom units for metrics.** The user stated this feature: you can define your own units, such as "bottle of water" = 16 fl oz and "large bottle of water" = 20 fl oz. A value entered in a custom unit converts to the metric's unit, here fluid ounces, when it is recorded. To decide: where custom units live, which metrics can use them, and what history keeps.
- [ ] **OPEN: step groups and tempo in sessions.** Building a session from a few inputs, such as reps, a tempo, and an optional time limit. Three forms: (1) "10 push-ups within 30 seconds", one step with a 30 s estimate and an Automatic metric of 10; (2) one push-up per loop, a 4 s step looped 10 times; (3) a tempo of 2 s down, 2 s hold, 2 s up, ten times. Forms 1 and 2 work today. Form 3 needs a group of steps that loops together inside a session or task. Today only a single step or a routine entry can loop.
- [ ] Timers (KIV-49)
- [ ] **OPEN: music library.** Run My Day has a music library with static and dynamic playlists and play history, as kivaro designed it (KIV-36 and its subtasks, KIV-171, KIV-293, KIV-294, KIV-299). To decide, one at a time: where the catalog is stored when each device has its own music folders (DR-0003); which file types are read; which tags are read, and that tags are never written; missing and moved files; static playlists; dynamic playlists with filters, sort, and a limit in tracks or minutes; the play queue; what counts as a play; offline copies; and playlist file export.
- [ ] Background music and playlists in routines (KIV-169, KIV-36), together with music cues: music used as a signal, such as background music that fades out when a step's time is up
- [ ] Routine run history (KIV-164)
- [ ] Summary or plan for any span (KIV-162.9)
- [ ] Metric target conditions: window, aggregation, and condition (KIV-162.3)
- [ ] Comments: can a comment be edited or deleted? (KIV-50.14)
