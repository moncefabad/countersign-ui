#!/usr/bin/env bash
# Runs the planned waves (design/Agent Test Plan.md): each wave = one brief and run number, A, B and C in parallel.
# Usage: AGENT_TEST_DIR=... scripts/agent-test/waves.sh [retest|heldout]
set -euo pipefail
cd "$(dirname "$0")/../.."
if [[ "${1:-}" == "heldout" ]]; then
  waves=("support-A-1 support-B-1 support-C-1" "support-A-2 support-B-2 support-C-2")   # design/Agent Test Held-Out Plan.md
elif [[ "${1:-}" == "retest" ]]; then
  waves=("trading-C-r1 email-C-r1 deploy-C-r1" "trading-C-r2 email-C-r2 deploy-C-r2")
else
  waves=("trading-A-1 trading-B-1 trading-C-1" "email-A-1 email-B-1 email-C-1" "deploy-A-1 deploy-B-1 deploy-C-1" "trading-A-2 trading-B-2 trading-C-2" "email-A-2 email-B-2 email-C-2" "deploy-A-2 deploy-B-2 deploy-C-2")
fi
for w in "${waves[@]}"; do
  echo "== wave: $w ($(date +%H:%M))"
  read -r -a ids <<< "$w"
  node scripts/agent-test/run.mjs "${ids[@]}"
done
