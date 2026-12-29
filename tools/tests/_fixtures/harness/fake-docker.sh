#!/bin/bash
set -euo pipefail

root=$1
computer=${FAKE_COMPUTER:-macBookPro}
state=$root/$computer
shift
mkdir -p "$state"/{container,volume,network,image}
printf '%s docker %s\n' "$computer" "$(printf '%s ' "$@" | tr '\n' ' ')" >> "$root/container-calls.log"

if [ -f "$state/docker-off" ]; then
  echo 'Cannot connect to the Docker daemon' >&2
  exit 1
fi

if [ -f "$state/docker-hangs" ]; then exec sleep 5; fi

read_options() {
  name=
  labels=
  image=
  command=()
  while [ $# -gt 0 ]; do
    case $1 in
      --name | --tag) name=$2; shift 2 ;;
      --label) labels+="$2"$'\n'; shift 2 ;;
      --env-file) cat "$2" > "$root/last-env-file"; shift 2 ;;
      --env | --volume | --publish | --network | --network-alias | --shm-size | --build-arg | --time | --format)
        shift 2 ;;
      --*) shift ;;
      *)
        image=$1
        shift
        command=("$@")
        break
        ;;
    esac
  done
}

read_label() {
  sed -n "s|^$2=||p" "$state/$1/labels"
}

save() {
  mkdir -p "$state/$1"
  printf '%s' "$labels" > "$state/$1/labels"
}

list() {
  local kind=$1 format=$2 path name
  shift 2
  for path in "$state/$kind"/*; do
    [ -d "$path" ] || continue
    name=$(basename "$path")
    local filter matches=yes
    for filter in "$@"; do
      if [ "${filter#*=}" = "$filter" ]; then
        grep -q "^$filter=" "$path/labels" || matches=
      else
        grep -qxF "$filter" "$path/labels" || matches=
      fi
    done
    [ -n "$matches" ] || continue
    if [ "${format#*|}" = "$format" ]; then
      echo "$kind $name"
    else
      echo "$kind|$name|$(read_label "$kind/$name" run-my-day.test-run)|$(read_label "$kind/$name" run-my-day.app-copy)"
    fi
  done
}

list_with_options() {
  local kind=$1 format= filters=()
  shift
  while [ $# -gt 0 ]; do
    case $1 in
      --filter) filters+=("${2#label=}"); shift 2 ;;
      --format) format=$2; shift 2 ;;
      *) shift ;;
    esac
  done
  list "$kind" "$format" ${filters[@]+"${filters[@]}"}
}

remove() {
  local kind=$1 name
  shift
  for name in "$@"; do
    case $name in --*) continue ;; esac
    rm -rf "${state:?}/$kind/$name"
  done
}

start_attached() {
  local name=$1 container=$state/container/$1 code=0
  echo running > "$container/status"
  (cd "$container/files/app" && bash "$container/command") || code=$?
  [ -d "$container" ] || exit 137
  if [ -f "$state/connection-drops" ]; then exit 255; fi
  echo exited > "$container/status"
  echo "$code" > "$container/exit-code"
  exit "$code"
}

case "$1" in
  version) echo ok ;;
  build)
    shift
    read_options "$@"
    save "image/$name"
    cat > "$state/image/$name/file"
    ;;
  create)
    shift
    read_options "$@"
    save "container/$name"
    mkdir -p "$state/container/$name/files/app"
    printf '%q ' ${command[@]+"${command[@]}"} > "$state/container/$name/command"
    echo created > "$state/container/$name/status"
    ;;
  cp)
    if [ "$2" = - ]; then
      target=$state/container/${3%%:*}/files${3#*:}
      mkdir -p "$target"
      tar -xf - -C "$target"
    else
      source=$state/container/${2%%:*}/files${2#*:}
      tar -cf - -C "$(dirname "$source")" "$(basename "$source")"
    fi
    ;;
  start)
    if [ "$2" = --attach ]; then start_attached "$3"; fi
    shift
    for name in "$@"; do echo running > "$state/container/$name/status"; done
    ;;
  stop) ;;
  rm)
    shift
    remove container "$@"
    if [ -f "$state/removal-is-busy" ]; then
      echo 'removal of container is already in progress' >&2
      exit 1
    fi
    ;;
  ps) shift; list_with_options container "$@" ;;
  logs) echo 'The web build failed' ;;
  inspect)
    for name in "${@:4}"; do
      [ -d "$state/container/$name" ] || exit 1
      case $3 in
        *Status*) echo "$(cat "$state/container/$name/status") $(cat "$state/container/$name/exit-code" 2>/dev/null || echo 0)" ;;
        *Running*https-port*) echo "$([ -f "$state/app-fails" ] && echo false || echo true) $(read_label "container/$name" run-my-day.https-port)" ;;
        *Running*) [ -f "$state/app-fails" ] && echo false || echo true ;;
        *) read_label "container/$name" run-my-day.https-port ;;
      esac
    done
    ;;
  run)
    if [ -f "$state/doppler-off" ]; then
      echo 'Doppler Error: you must provide a token' >&2
      exit 1
    fi
    cat "$root/development-settings"
    ;;
  image | volume | network)
    kind=$1
    action=$2
    shift 2
    case $action in
      inspect) [ -d "$state/$kind/$1" ] || exit 1 ;;
      create)
        read_options "$@"
        [ -d "$state/$kind/$image" ] || save "$kind/$image"
        ;;
      ls) list_with_options "$kind" "$@" ;;
      rm) remove "$kind" "$@" ;;
    esac
    ;;
esac
