# Running device

One device runs your day at a time. The running device plays every announcement and runs every step. Every other open device shows only the name of the running routine and "Run here". It plays nothing, and you can edit there. "Run here" on another device makes it the running device, and moves the run to it. The runs that wait as paused move too, and stay paused. Starting a run on a device that is not the running device also makes it the running device, the same as "Run here". The running device stays the running device until you press "Run here" or start a run on another device. When the running device goes down, no other device takes over until you press "Run here" or start a run on it.

```text
Phone is the running device; the laptop is open
07:00  Morning starts on the phone; the laptop shows its name and "Run here"
07:10  the phone's battery dies -> downtime
07:12  you press "Run here" on the laptop -> the laptop runs Morning
next day 07:00  Morning starts on the laptop
next day 12:00  you start the Stretch routine on the phone -> the phone is the running device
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
