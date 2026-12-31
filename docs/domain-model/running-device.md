# Running device

One device runs your day at a time. The running device plays every announcement and runs every step. Every other open device shows one bar for each run, with its name and "Run here". The run can be of a routine, a task, or a step. The bar of a paused run says that it is paused. The device plays nothing of these runs, and you can edit there. "Run here" on another device makes it the running device, and runs that run there, also when it was paused. Every other run moves too, and waits as paused. A task in the background moves with them, and returns on the device that you moved to. Starting a run on a device that is not the running device also makes it the running device, the same as "Run here". The running device stays the running device until you press "Run here" or start a run on another device. When the running device goes down, no other device takes over until you press "Run here" or start a run on it. The run counts by the clock in the meantime, as app-downtime.md describes.

```text
Phone is the running device; the laptop is open
07:00  Morning starts on the phone; the laptop shows its name and "Run here"
07:10  the phone's battery dies -> Morning keeps counting by the clock
07:12  you press "Run here" on the laptop -> the laptop runs Morning, 12 min after its start
next day 07:00  Morning starts on the laptop
next day 12:00  you start the Stretch routine on the phone -> the phone is the running device
```

```text
Laptop is the running device; the phone is open
07:00  Morning runs on the laptop
07:05  you start the Stretch routine on the phone
       -> Morning pauses and moves to the phone
       -> the laptop shows a bar for Stretch, and a bar for Morning as paused
07:08  you press "Run here" for Morning on the laptop
       -> Morning runs on the laptop
       -> Stretch pauses and moves to the laptop
       -> the phone shows a bar for Morning, and a bar for Stretch as paused
```

```text
Housework routine: Laundry (Load washer 5 min, Wash 45 min in the background, Load dryer 5 min), Vacuum 60 min
09:00  Housework starts on the phone
09:05  Wash goes to the background, Vacuum starts
09:10  you press "Run here" for Housework on the laptop
       -> Vacuum runs on the laptop, and Wash stays in the background with 40 min left
10:05  Vacuum done -> Laundry returns on the laptop, and Load dryer starts
       -> the phone plays nothing
```

A block starts only on the running device. When that device is off, or its browser data was cleared, the block does not start by itself on another device. While the event of the block is on, every other open device shows the bar of the block with "Run here". "Run here" makes that device the running device and starts the block there. A block with nothing to play shows no bar. The bar of a block goes away when its event ends, also when the running device is off.

```text
Phone is the running device, and its battery is empty; the laptop is open
07:00  the event Morning starts -> the laptop shows a bar for Morning, and plays nothing
07:10  you press "Run here" on the laptop
       -> the laptop is the running device, and Morning starts there
next day 07:00  Morning starts on the laptop
```

A run can start on a device that is offline. When two devices each start a run while offline, the later start wins, and the other run counts as paused from the moment of the later start. "Run here" counts as a start. Steps done on either device still count. A run that ends on two devices is recorded once.

```text
The phone and the laptop are both offline
09:00  you start the Stretch routine on the phone
09:05  you start the Laundry task on the laptop
09:10  you confirm "Hamstrings" done on the phone
09:20  both devices connect
       -> Laundry started later, so it wins; the laptop is the running device
       -> Stretch counts as paused from 09:05
       -> "Hamstrings" stays done
```
