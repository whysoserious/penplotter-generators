#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "usage: $(basename "$0") <input.svg>" >&2
  exit 1
fi

input=$1
if [[ ! -f $input ]]; then
  echo "error: file not found: $input" >&2
  exit 1
fi

# a file whose strokes are ordered to keep the pen off wet ink says so in its header;
# sorting or merging them would undo that
if grep -q 'plot-order: keep' <(head -c 8192 "$input"); then
  vpype read "$input" linesimplify write output.svg
  echo "wrote output.svg (the order of the strokes kept)"
  exit
fi

vpype read "$input" linesort --two-opt --passes 2 linemerge linesimplify write output.svg
echo "wrote output.svg"
