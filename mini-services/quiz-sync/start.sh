#!/bin/bash
# Auto-restart wrapper for the quiz-sync service.
# The dev sandbox occasionally sends signals to background processes
# when Next.js rebuilds; this wrapper respawns the service if it dies.

cd /home/z/my-project/mini-services/quiz-sync

while true; do
  echo "[$(date '+%H:%M:%S')] Starting quiz-sync..."
  bun index.ts
  EXIT_CODE=$?
  echo "[$(date '+%H:%M:%S')] quiz-sync exited with code $EXIT_CODE, restarting in 2s..."
  sleep 2
done
