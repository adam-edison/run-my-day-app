# Spike test: DR-0025, server-sent events through Tailscale Serve

Question: do server-sent events reach a second device through Tailscale Serve on time, with no buffering?

## Known limits

- The Tailscale Serve docs say nothing about streaming, buffering, or server-sent events. This manual test is the only check.

## Setup

Run these from the repository root. They open the spike branch in its own folder next to the repository, so this sheet on main stays open. When you are done, go back to the repository root and run `git worktree remove ../spike-dr-0025`.

On the server machine:

```
git worktree add ../spike-dr-0025 spike/dr-0025-sse-tailscale
cd ../spike-dr-0025
cd spikes/sse-tailscale
npm ci
npm start
```

The server runs on http://127.0.0.1:3000. Then run:

```
tailscale serve --bg --https=443 http://127.0.0.1:3000
```

HTTPS must be enabled for the tailnet in the Tailscale admin console. `tailscale serve status` prints the URL, in the form `https://<machine-name>.<tailnet-name>.ts.net/`.

## Steps

1. On a second device, connect to the tailnet in the Tailscale app.
2. Open the URL from `tailscale serve status`.
3. Watch for at least 3 minutes. Each line shows "server <time> | received <time>".
4. Optional: on the second device, run `curl -N https://<machine-name>.<tailnet-name>.ts.net/events`.
5. When done, run `tailscale serve reset` on the server machine.

## Pass condition

A new line appears every 2 seconds, with no bursts and no long gaps. On each line, the server time and the received time are within a fraction of a second of each other, assuming both clocks are roughly in sync. In step 4, curl prints one `data:` line every 2 seconds.

Fail: lines arrive in batches, the received time drifts behind the server time, or "error, reconnecting" appears.

## Result

- Date:
- Server machine:
- Second device and browser:
- Lines arrive every 2 seconds (yes / no):
- Largest gap between server time and received time:
- Any batching or reconnecting (yes / no):
- Step 4, curl streams every 2 seconds (yes / no / skipped):
- Pass or fail:
- Notes:
