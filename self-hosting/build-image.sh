#!/bin/sh
set -eu

cd "$(dirname "$0")/.."

if [ "$#" -ne 1 ]; then
  echo "Give the version of the image, such as: sh self-hosting/build-image.sh 0.1.0" >&2
  exit 1
fi

docker build --file docker/server/Dockerfile --tag "run-my-day-server:$1" .
echo "Built the image run-my-day-server:$1"
