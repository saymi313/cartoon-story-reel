#!/bin/bash
# bash batch.sh <project> <project> ...   renders them one after another; prints only each reel's check result
for p in "$@"; do echo "== $p"; bash "$p/reel.sh" 2>&1 | tail -6; done
