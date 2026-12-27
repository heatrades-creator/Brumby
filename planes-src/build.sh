#!/bin/bash
# build.sh ID ... makes planes from start to finish and puts them in the app. Four at a time, about a minute each.
cd "$(dirname "$0")"; PY=${PY:-python3}; each(){ printf '%s\n' "${@:3}" | T=1 NOLOOK=1 xargs -P "$1" -n 1 "$PY" -W ignore $2; }
each 4 make.py "$@" && each 4 pics.py "$@" && mkdir -p out && rm -rf out/planes && cp -r ../planes out/ && each 4 "pack.py out" "$@" && each 4 keep.py "$@" || exit 1
"$PY" pack.py out && cp out/planes/*.bin ../planes/ && cp out/sides.bin ../sides.bin && node tops.js && echo "Now run node tools/check.js, look at her in the hangar, and stamp it."
