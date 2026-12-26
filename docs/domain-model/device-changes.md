# Device changes

Each device saves a change at once and sends it to the server later, in the order the changes were made. This includes every change to a task view: a new view, its name, its filter, its sort, its manual order, and its deletion. A change that cannot reach the server waits and is sent again. The other changes wait behind it.

A change that the server refuses stays on the device, marked refused, through reloads and new app versions. The task, routine, or task view shows the refusal until that change is accepted or replaced. The changes after a refused change keep being sent.

A refused change is sent again each time the device starts a new app version, and each time you change that task, routine, or task view. When a newer save of a task or a routine is accepted, it replaces that item's earlier refused saves. For a task view, it replaces only refused saves of the same kind: an accepted new name does not replace a refused manual order. A refused step done, completion, undo, or delete stays refused until the server accepts it.

```text
Waiting: save "Vitamins" with 1 time, then rename "Pay rent" to "Pay March rent"
the server refuses the "Vitamins" save: 1 completion is already done
-> "Vitamins" shows the refusal; its save stays, marked refused
-> the rename is sent and accepted

you change "Vitamins" to 5 times
-> the refused save with 1 time is sent again and refused again
-> the save with 5 times is sent and accepted
-> the refused save is replaced; "Vitamins" shows no refusal

Refused: step done "Floor" in the task "Cleaning"
you rename "Cleaning" to "Clean kitchen"
-> step done "Floor" is sent again and refused again
-> the rename is sent and accepted
-> step done "Floor" stays refused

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

## Tasks page

The Tasks page shows the tasks on the device right away when it opens, and updates when the server answers. When the server does not answer, the tasks on the device stay on the page.

```text
The device has Pay rent, Buy milk. The laptop renamed "Buy milk" to "Buy oat milk".

you open the Tasks page  -> Pay rent, Buy milk
the server answers       -> Pay rent, Buy oat milk
```
