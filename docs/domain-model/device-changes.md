# Device changes

Each device saves a change at once and sends it to the server later, in the order the changes were made. This includes every change to a task view: a new view, its name, its filter, its sort, its manual order, and its deletion. A change that cannot reach the server waits and is sent again. The other changes wait behind it.

A change that the server accepts shows on every other open device within 2 seconds, without a reload. A device that lost its connection catches up when it connects again.

You can open the page of a task, a routine, a playlist, or a block that the device does not have yet. The page then says that it could not be found. When the item arrives on the device, the page shows it with its comments, without a reload.

```text
The phone is offline.
laptop  you add the routine "Evening routine"
phone   you open the page of "Evening routine"  -> "This routine could not be found."
the phone is online again                       -> the page shows "Evening routine"
```

A change that the server refuses stays on the device, marked refused, through reloads and new app versions. The task, routine, or task view shows the refusal until that change is accepted or replaced. The changes after a refused change keep being sent.

A refused change is sent again each time the device starts a new app version, and each time you change that task, routine, or task view. It is sent once more after another change to that item is accepted, because that change can remove the reason for the refusal. When a newer save of a task or a routine is accepted, it replaces only that item's earlier refused saves of the same fields. "Next date" counts as a save of the due date. For a task view, it replaces only refused saves of the same kind: an accepted new name does not replace a refused manual order. A refused step done, completion, undo, or delete stays refused until the server accepts it.

An undo that the server can never accept is dropped. The device shows the server's version of the task, and says once that the change cannot be undone. This happens when the task changed after the completion, or when another device checked off the same step first. When the server refused the change itself, the device forgets both the change and its undo, because the server never made the change.

```text
Waiting: save "Vitamins" with 1 time, then rename "Pay rent" to "Pay March rent"
the server refuses the "Vitamins" save: 1 completion is already done
-> "Vitamins" shows the refusal; its save stays, marked refused
-> the rename is sent and accepted

you change "Vitamins" to 5 times
-> the refused save with 1 time is sent again and refused again
-> the save with 5 times is sent and accepted
-> the refused save is replaced; "Vitamins" shows no refusal

Refused: save "Vitamins" with 1 time
you rename "Vitamins" to "Vitamin D"
-> the save with 1 time is sent again and refused again
-> the rename is sent and accepted
-> the save with 1 time is sent once more and stays refused
-> "Vitamin D" still shows the refusal
you change it to 5 times
-> accepted, and the refusal goes away

Refused: step done "Floor" in the task "Cleaning"
you rename "Cleaning" to "Clean kitchen"
-> step done "Floor" is sent again and refused again
-> the rename is sent and accepted
-> step done "Floor" is sent once more and stays refused

Refused: a daily repeat for "Water plants", because the laptop cleared its due date
you set "Water plants" due Friday
-> the repeat is sent again and refused again
-> the due date is accepted
-> the repeat is sent once more and accepted; "Water plants" shows no refusal

The phone is offline. "Clean kitchen" has the step Dishes.
phone   you check off Dishes, and then press Undo
laptop  you check off Dishes
the phone is online again
-> the undo is dropped, because the completion that counts is the laptop's
-> Dishes is done on both, and the phone says that it cannot be undone

Refused: save "Vitamins" with 1 time
the device starts a new app version
-> the save is sent again; the server now accepts it
-> "Vitamins" shows no refusal
```

A change to a task view that was deleted on another device is dropped, because the deletion wins.

When two devices change the manual order of the same view, the order that the server receives last wins. A task that joins a manual view on one device is added at the end, so it never replaces an order from another device.

```text
"Errands" has the manual order Pay rent, Buy milk on both devices. The phone is offline.

phone   you add Fix sink, which joins "Errands"  -> Pay rent, Buy milk, Fix sink
laptop  you drag Buy milk to the top             -> Buy milk, Pay rent
the phone is online again                        -> Buy milk, Pay rent, Fix sink on both
```

## Two devices change the same item

Each save of a task or a routine sends only what you changed. When two devices change different fields, both changes are kept, also when one device was offline. When they change the same field, the change that the server receives last wins. The due date, its time, its time zone, and whether a missed date moves on, with "Skip it" or "Move it to the next day", are one field. The repeat, with "Keep them all" or "Keep just one", is another field.

```text
The phone is offline.
laptop  you rename "Pay rent" to "Pay March rent"
phone   you set "Pay rent" due Friday
the phone is online again  -> "Pay March rent", due Friday on both
```

Each step, each step group, and each routine entry is an item of its own. Every added, changed, or deleted one is kept. When both devices change the order, the order that the server receives last wins. When only one device changes the order, an item that the other device added keeps its place after the item above it.

```text
"Clean kitchen" has the steps Dishes, Floor. The phone is offline.
laptop  you add the step Counters
phone   you rename Floor to "Mop floor"
the phone is online again  -> Dishes, Mop floor, Counters on both
```

When one device deletes a step, a step group, or a routine entry that another device changes, the deletion wins.

```text
"Clean kitchen" has the steps Dishes, Floor. The phone is offline.
laptop  you delete Floor
phone   you rename Floor to "Mop floor"
the phone is online again  -> Dishes; Floor stays deleted
```

Each sound, vibration, and announcement in the list of a step is an item of its own too, the same as a track in a playlist. When both devices add the announcement again, the list keeps one.

```text
"Plank" plays only its announcement when it starts. The phone is offline.
laptop  you add the sound "Whistle"
phone   you add the sound "Magic"
the phone is online again  -> "Plank" plays the announcement, Magic, Whistle on both
```

When the moves of two devices together would put a group inside a group that is already inside a group, the change that the server receives last is refused.

```text
laptop: moves group "Round" into group "Set"
phone, offline: moves group "Set" into group "Workout"
phone goes online -> refused, "Round" would be inside "Set" inside "Workout"
```

A playlist follows the rules of a routine in this whole document. Its name is one field, and each place in its list is an item of its own, the same as a routine entry. This includes refused changes, open editors, and changes made offline. A playlist has no undo and redo yet.

A block follows the rules of a routine in this whole document too. Its name, its buffer, whether it repeats its list, the switch of each of its four announcements, and the length of its block-end warning are one field each, and each place in its list is an item of its own. When two devices give two blocks the same name while they are offline, the name that the server receives second is refused.

```text
"Kitchen" has the tracks Sunday Socks, Second Cup. The phone is offline.
laptop  you add First Coffee
phone   you move Second Cup to the top
the phone is online again  -> Second Cup, First Coffee, Sunday Socks on both
```

The category of a task is one field. Each of its tags is an item of its own, so every tag that you add or remove is kept.

```text
"Water plants" has no tags. The phone is offline.
laptop  you add the tag Garden
phone   you add the tag Watering
the phone is online again  -> Garden, Watering on both
```

The name, the color, and the place of a tag are three fields, and so are those of a category. A change to a tag or a category that was deleted on another device is dropped, because the deletion wins. When the same name is added in the same place on two devices, the two become one, as in tasks.md. When a device deletes a tag or a category that has become one with another device's, the other one stays, because the device deleted only the one it knew about. A move that another device's move has made impossible is refused.

```text
The phone is offline.
laptop  you add the tag Calls, and tag "Call bank" with it
phone   you add the tag Calls, and tag "Call the dentist" with it
the phone is online again  -> one tag Calls on both, with both tasks

The phone is offline.
laptop  you add the tag Calls, and tag "Call bank" with it
phone   you add the tag Calls, and delete it
the phone is online again  -> "Call bank" still has the tag Calls on both

Tags: Home, Work. The phone is offline.
laptop  you move Home into Work
phone   you move Work into Home
the phone is online again  -> the phone's move is refused; Work/Home on both
```

The name of a sound of your own is one field. When one device removes a sound that another device renames, the sound stays removed. A sound that you remove also leaves the list of each step that plays it, on every device. The file of a sound never leaves its device.

```text
The phone is offline. The step "Plank" plays the sound "Whistle".
laptop  you remove the sound "Whistle"
phone   you rename it to "Coach"
the phone is online again  -> the sound is gone on both, and "Plank" does not play it
```

## Open editors

An open task or routine updates each field that you are not changing. A field that you are changing stays as you typed it, and your save wins for that field. While you drag or select steps or routine entries, a change from another device waits until you finish.

```text
"Pay rent" is open on the phone. You are typing in its notes.
laptop  you rename it to "Pay March rent"
-> the phone shows "Pay March rent", and your notes stay as you typed them
```

When a routine is refused because of an entry that you added, the entry stays in the open routine until you remove it or undo it.

```text
"Evening routine" is open on the phone.
laptop  you put Evening routine inside Weekday routine
phone   you put Weekday routine inside Evening routine
-> refused, Evening routine would contain itself; Weekday routine stays in the list
phone   you remove Weekday routine  -> the refusal goes away
```

Undo and Redo reverse only the changes that you made in the open editor. When another device changed the same field after you, Undo puts back the value from before your change.

```text
"Pay rent" is open on the phone.
phone   you set the priority to High
laptop  you rename it to "Pay March rent"  -> the phone shows "Pay March rent"
phone   you press Undo                     -> no priority; the title stays "Pay March rent"
```

Undo of a step done or a completion reverses only that completion. A step that another device checked off stays done. A due date or repeat that changed after the completion stays as it is.

```text
"Clean kitchen" is open on both devices.
phone   you check off Dishes
laptop  you check off Floor  -> the phone shows Floor done
phone   you press Undo       -> only Dishes is not done

"Water plants" repeats daily and is due December 17.
phone   you complete it                   -> due December 18
laptop  you change the repeat to weekly
phone   you press Undo                    -> due December 17, repeats weekly
```

The open comments of a task update too. A comment that you are typing stays as you typed it.

```text
The comments of "Fix sink" are open on the phone. You are typing a new comment.
laptop  you add the comment "Bought the tube"
-> the phone shows "Bought the tube", and your typed text stays
```

## Tasks page

The Tasks page shows the tasks on the device right away when it opens, and updates when the server answers. When the server does not answer, the tasks on the device stay on the page.

```text
The device has Pay rent, Buy milk. The laptop renamed "Buy milk" to "Buy oat milk".

you open the Tasks page  -> Pay rent, Buy milk
the server answers       -> Pay rent, Buy oat milk
```
