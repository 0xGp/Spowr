# 06 Live create + withdraw on Aevum (cast)

Status: resolved  
Type: task  
Blocked by: 05

## Goal

Complete ticket 05 “done when”: one funded **Pay Run** / **Salary Stream** and one **Worker** **Withdraw** in tUSD8 on chain `44005`, via cast/script — no UI.

## Done when

- approve + createStream tx hashes on explorer
- withdraw tx hash on explorer after Accrued > 0
- `docs/DEPLOYMENTS.md` updated
- No frontend work

## Spec

`.scratch/funded-salary-stream/spec.md` + `docs/SCOPE.md` demo acceptance item 2


## Answer

Live cast flow on Aevum (no UI). Stream id 1, 0.5 tUSD8 / 120s.

- Approve: https://explorer-test.qday.info/tx/0xc62e0935e1b08231f0b5a2bf451bc9c1eec1eca8cd2fa25d7d4ddbae5f768340
- createStream: https://explorer-test.qday.info/tx/0xfef04aac538d30ada7be62c6ab531ff89ce80ee64dc1b1c99083695a3f7e9eb5
- withdraw: https://explorer-test.qday.info/tx/0xb2f2107bbf15fbf1c89d40cf13cd0d345de24c7b64e7214d6f948d16d42fe1e4

Script: `scripts/live-stream-demo.sh`. Docs: `docs/DEPLOYMENTS.md`.
