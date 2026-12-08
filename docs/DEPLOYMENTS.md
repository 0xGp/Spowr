# Deployments

## Aevum testnet (chain 44005)

| Item | Value |
|---|---|
| Contract | `SalaryStream` |
| Address | [`0xE8c74A6a3967DFEc10669e435ddfe4f84392239F`](https://explorer-test.qday.info/address/0xE8c74A6a3967DFEc10669e435ddfe4f84392239F) |
| Token (tUSD8) | [`0x456569838f1d43009A91ebA4263147Afd7233483`](https://explorer-test.qday.info/address/0x456569838f1d43009A91ebA4263147Afd7233483) |
| Deployer | `0xCc466eE77AC0722a8eeD11db6522BcE0EA982074` |
| Deploy tx | [`0x2ec8cb5b8bc052a6b9882b6b2d5eb12b0773fd62610f4eceb58028d10467cb61`](https://explorer-test.qday.info/tx/0x2ec8cb5b8bc052a6b9882b6b2d5eb12b0773fd62610f4eceb58028d10467cb61) |
| Broadcast log | `blockchain/broadcast/DeploySalaryStream.s.sol/44005/run-latest.json` |

## Live demo flow (ticket 06 — cast, no UI)

Stream id **1**, Deposit **0.5 tUSD8**, duration **120s**. Same wallet acted as Employer and Worker for the cast proof.

| Step | Tx | Explorer |
|---|---|---|
| Approve tUSD8 | `0xc62e0935e1b08231f0b5a2bf451bc9c1eec1eca8cd2fa25d7d4ddbae5f768340` | [link](https://explorer-test.qday.info/tx/0xc62e0935e1b08231f0b5a2bf451bc9c1eec1eca8cd2fa25d7d4ddbae5f768340) |
| createStream | `0xfef04aac538d30ada7be62c6ab531ff89ce80ee64dc1b1c99083695a3f7e9eb5` | [link](https://explorer-test.qday.info/tx/0xfef04aac538d30ada7be62c6ab531ff89ce80ee64dc1b1c99083695a3f7e9eb5) |
| withdraw | `0xb2f2107bbf15fbf1c89d40cf13cd0d345de24c7b64e7214d6f948d16d42fe1e4` | [link](https://explorer-test.qday.info/tx/0xb2f2107bbf15fbf1c89d40cf13cd0d345de24c7b64e7214d6f948d16d42fe1e4) |

Reproduce: `bash scripts/live-stream-demo.sh` (needs root `.env` with `PRIVATE_KEY`).

Status: **VERIFIED** — deploy + funded create + withdraw on Aevum.
