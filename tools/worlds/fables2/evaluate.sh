#!/bin/bash
# Run from the repo root, after training both widths.
set -eu
: "${RUN:?Set RUN to the experiment directory}"
: "${PY:?Set PY to the MLX python executable}"
scripts=tools/worlds/fables2
sample() {
  node "$scripts/sample.js" "$RUN" "$@"
}
if [ "${1:-}" = baseline ]; then
  "$PY" tools/worlds/train.py --fables --dump-corpus "$RUN/old.txt"
  sample fables 1 10000
  exit
fi
for width in 112 80; do
  if [ "${1:-}" = early ]; then
    "$PY" "$scripts/export.py" "$RUN/$width-1000.npy" "$RUN/$width-2000.npy" "$RUN/$width-4000.npy"
    for step in 1000 2000 4000; do
      sample "$width-$step.bin" 1 500
    done
  else
    "$PY" "$scripts/export.py" "$RUN/$width-6000.npy" "$RUN/$width-7820.npy" "$RUN/$width-9420.npy"
    for step in 7820 9420; do
      for shard in 0 1 2 3; do
        sample "$width-$step.bin" 1 10000 "$shard" 4 &
        jobs_list="${jobs_list:-} $!"
      done
      for job in $jobs_list; do wait "$job"; done
      jobs_list=''
    done
    sample "$width-6000.bin" 1 500
    sample "$width-7820.float" 1 500
    for temp in 0.8 1.2; do sample "$width-7820.bin" "$temp" 500; done
  fi
done
