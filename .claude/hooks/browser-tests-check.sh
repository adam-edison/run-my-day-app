#!/usr/bin/env bash
set -euo pipefail

input=$(cat)
if [ "$(jq -r '.stop_hook_active' <<< "$input")" = "true" ]; then
  exit 0
fi

failed_url=$(gh run list --workflow browser-tests.yaml --branch main --status completed --limit 1 \
  --json conclusion,url \
  --jq '.[0] | select(.conclusion != "success" and .conclusion != "skipped") | .url' 2> /dev/null || true)

if [ -n "$failed_url" ]; then
  jq -cn --arg url "$failed_url" '{
    decision: "block",
    reason: ("The latest Browser tests run on main did not pass: " + $url + ". Read its failures with gh run view --log-failed, then fix them or file a ticket before ending the turn.")
  }'
fi
