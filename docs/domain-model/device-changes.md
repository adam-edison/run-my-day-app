# Device changes

Each device saves a change at once and sends it to the server later, in the order the changes were made. A change that cannot reach the server waits and is sent again. The other changes wait behind it.

A change that the server refuses stays on the device, marked refused, through reloads and new app versions. The task or routine shows the refusal until that change is accepted or replaced. The changes after a refused change keep being sent.

A refused change is sent again each time the device starts a new app version, and each time you change that task or routine. When a newer save of a task or routine is accepted, it replaces that item's earlier refused saves. A refused step done, completion, undo, or delete stays refused until the server accepts it.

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
