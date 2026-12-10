# Deployments

## Aevum testnet (chain 44005) — current

| Item | Value |
|---|---|
| `SalaryStream` (v2: manager + claimant) | [`0x43f95C16352279d8906065332465236b33865057`](https://explorer-test.qday.info/address/0x43f95C16352279d8906065332465236b33865057) |
| `StreamClaim` | [`0xfC21A343EcfCa5fec45892bF80d0EaD068658D2C`](https://explorer-test.qday.info/address/0xfC21A343EcfCa5fec45892bF80d0EaD068658D2C) |
| tUSD8 | [`0x456569838f1d43009A91ebA4263147Afd7233483`](https://explorer-test.qday.info/address/0x456569838f1d43009A91ebA4263147Afd7233483) |
| Deployer | `0xCc466eE77AC0722a8eeD11db6522BcE0EA982074` |
| Deploy SalaryStream | [`0xc85fe827…`](https://explorer-test.qday.info/tx/0xc85fe827ca9721f9cbbacbd8ad9b585e7c78f3953193b376c8c996df3ee9145e) |
| Deploy StreamClaim | [`0x8d618f4e…`](https://explorer-test.qday.info/tx/0x8d618f4e33e2b040deacf667133deaa13f24bc8a70731c4c0ef6f2db650e645c) |

## Live proofs on v2

| Step | Tx |
|---|---|
| setManager | [`0x45f3357c…`](https://explorer-test.qday.info/tx/0x45f3357c5d2e5ed6f37c3070eb3646b82bd4008587ded351fa75e1e6a1a7aaaf) |
| createStream (id 1) | [`0x80e85767…`](https://explorer-test.qday.info/tx/0x80e8576738ac8a828ff153019fe0c45030914ebba4c5ba26addd45ea6b6e970e) |
| cancel (Accrued kept / Unvested returned) | [`0x2bfec64b…`](https://explorer-test.qday.info/tx/0x2bfec64b2fd271fc4bf53be51ede307c8dc24a79ac046bd45b9d9e15d1f1331b) |

Stream 1 on v2: **cancelled = true** (VERIFIED).

## Earlier v1 (history)

| Item | Value |
|---|---|
| `SalaryStream` v1 | `0xE8c74A6a3967DFEc10669e435ddfe4f84392239F` |
| create + withdraw demo | see git history / prior DEPLOYMENTS |

## Model pass

| Item | Value |
|---|---|
| `ModelPass` | [`0xEc1714c69F21A81861e5EeaB1BACe8B4671110aF`](https://explorer-test.qday.info/address/0xEc1714c69F21A81861e5EeaB1BACe8B4671110aF) |
| Deploy tx | [`0xc8861b4a2dd995fe447344386cf1338aacf74e71308a654f5e1ce9a2a5631748`](https://explorer-test.qday.info/tx/0xc8861b4a2dd995fe447344386cf1338aacf74e71308a654f5e1ce9a2a5631748) |
| Plan | 1 tUSD8, 7 days, treasury = deployer `0xCc466eE77AC0722a8eeD11db6522BcE0EA982074` |
| Subscribe | NOT VERIFIED — demo wallet held 0.866666 tUSD8 when deploy finished; the pass costs 1 tUSD8 |

## API

`server/` — Express + viem. `cd server && npm install && npm start` then `GET /health`, `GET /stream/:id`. The public app is [https://spowr.vercel.app](https://spowr.vercel.app).

## Tests

`cd blockchain && forge test` → **15 passed** (stream + manager + claim).
