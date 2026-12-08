#!/usr/bin/env bash
# Live Aevum demo: approve → createStream → wait → withdraw (no UI).
# Requires: forge/cast, root .env with PRIVATE_KEY. Never prints the key.
set -euo pipefail
export PATH="${HOME}/.foundry/bin:${PATH}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
set -a
# shellcheck disable=SC1091
source .env
set +a
case "${PRIVATE_KEY}" in 0x*|0X*) ;; *) PRIVATE_KEY="0x${PRIVATE_KEY}" ;; esac

RPC="${AEVUM_RPC_URL:-https://rpc-test.qday.info}"
TUSD8="${TUSD8_ADDRESS:-0x456569838f1d43009A91ebA4263147Afd7233483}"
STREAM="${SALARY_STREAM_ADDRESS:-0xE8c74A6a3967DFEc10669e435ddfe4f84392239F}"
ME=$(cast wallet address --private-key "$PRIVATE_KEY")
DEPOSIT="${DEPOSIT:-500000}"
DURATION="${DURATION:-120}"
NOW=$(cast block latest --rpc-url "$RPC" --field timestamp)
START=$NOW
END=$((NOW + DURATION))

txhash() { rg -o 'transactionHash[[:space:]]+0x[a-fA-F0-9]{64}' | awk '{print $2}' | head -1; }

echo "me=$ME stream=$STREAM deposit=$DEPOSIT duration=${DURATION}s"
echo "approve..."
OUT=$(cast send "$TUSD8" "approve(address,uint256)" "$STREAM" "$DEPOSIT" --rpc-url "$RPC" --private-key "$PRIVATE_KEY")
echo "approve_tx=$(echo "$OUT" | txhash)"
echo "createStream..."
OUT=$(cast send "$STREAM" "createStream(address,uint256,uint64,uint64)" "$ME" "$DEPOSIT" "$START" "$END" --rpc-url "$RPC" --private-key "$PRIVATE_KEY")
echo "create_tx=$(echo "$OUT" | txhash)"
ID=$(cast call "$STREAM" "nextStreamId()(uint256)" --rpc-url "$RPC")
WAIT=$((DURATION * 2 / 3))
echo "stream_id=$ID waiting ${WAIT}s..."
sleep "$WAIT"
echo "accrued=$(cast call "$STREAM" "accrued(uint256)(uint256)" "$ID" --rpc-url "$RPC")"
echo "withdraw..."
OUT=$(cast send "$STREAM" "withdraw(uint256)" "$ID" --rpc-url "$RPC" --private-key "$PRIVATE_KEY")
echo "withdraw_tx=$(echo "$OUT" | txhash)"
echo "done"
