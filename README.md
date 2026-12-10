# Aesum

**Spowr** is funded salary for remote workers on QDay Aevum. The employer locks official tUSD8 when a pay run starts. The worker sees that lock, withdraws what they have earned, and a cancel returns only the unused part.

Scaffolded from [0xGp/architecture-scaffold](https://github.com/0xGp/architecture-scaffold).

## Use it

The payroll desk is public at [https://spowr.vercel.app](https://spowr.vercel.app).

Employer desk, checkout, and the worker receipt talk to the Aevum contracts through that same site. The signing key stays in the host environment. It is not in the page.

## The problem

Remote and international contractors are paid on a promise. The salary is not in a vault until someone decides to send it. The worker cannot see the funds, cannot prove the income from the contract, and cannot tell what comes back to the employer if the job ends early.

That is the payroll problem this repo solves. Proof of the stream, and a small liquidity prototype, sit on the same lock. They do not replace it.

## How Aevum is used

Settlement is only on **QDay Aevum testnet**, chain **`44005`**.

| Rail | What we use |
|---|---|
| Network | Aevum testnet. RPC `https://rpc-test.qday.info`. Explorer `https://explorer-test.qday.info` |
| Money | Official **tUSD8**, 6 decimals, `0x456569838f1d43009A91ebA4263147Afd7233483`. We do not deploy our own token |
| Contracts | Our own Solidity on that chain. The QDay Payment SDK and streaming APIs are unpublished (Q1 2027), so the pay run is `SalaryStream`, not an SDK stream. See [ADR 001](docs/decisions/001-qday-infra-own-contracts.md) |
| Gas | Testnet tQDAY from the [faucet](https://faucet.qday.info/en) |

A pay run pulls tUSD8 into `SalaryStream` in the create transaction. Accrual, withdraw, and cancel are further transactions on the same contract. Anyone can read the stream on the explorer.

| Contract | Address |
|---|---|
| `SalaryStream` | [`0x43f95C16352279d8906065332465236b33865057`](https://explorer-test.qday.info/address/0x43f95C16352279d8906065332465236b33865057) |
| `StreamClaim` | [`0xfC21A343EcfCa5fec45892bF80d0EaD068658D2C`](https://explorer-test.qday.info/address/0xfC21A343EcfCa5fec45892bF80d0EaD068658D2C) |
| tUSD8 | [`0x456569838f1d43009A91ebA4263147Afd7233483`](https://explorer-test.qday.info/address/0x456569838f1d43009A91ebA4263147Afd7233483) |

Deploy and live transaction hashes are in [docs/DEPLOYMENTS.md](docs/DEPLOYMENTS.md).

## The solution

1. The employer creates a stream and locks the **full salary** in tUSD8 for a start and end time.
2. The worker’s balance **accrues linearly** between those times.
3. The worker **withdraws accrued pay** at any time. What is already earned stays theirs.
4. If the job ends early, **cancel returns only the unvested remainder** to the employer. That is the clawback rule.
5. An employer can name a **manager** with a per-stream spend cap.
6. `StreamClaim` is a labelled prototype: the worker can list a claim on accrued pay. It is not a lending market.

The app in `web/` is the Spowr desk: employer payroll, the lock form, and the worker receipt.

## Contract folder structure

Foundry project in `blockchain/`. Solidity `0.8.26`, EVM Shanghai.

```text
blockchain/
├── foundry.toml
├── src/
│   ├── Aevum.sol                 # chain id 44005 and official tUSD8 address
│   ├── SalaryStream.sol          # lock, accrue, withdraw, cancel unvested only
│   ├── StreamClaim.sol           # prototype claim on accrued pay
│   └── interfaces/
│       └── IERC20.sol
├── script/
│   ├── DeploySalaryStream.s.sol  # deploy the pay-run contract
│   └── DeployAll.s.sol           # deploy SalaryStream and StreamClaim
└── test/
    ├── SalaryStream.t.sol        # lock, accrue, withdraw, cancel, auth
    ├── StreamClaim.t.sol
    └── mocks/
        └── MockERC20.sol
```

`blockchain/lib/forge-std` is the Foundry test library.

## Run the API locally

```bash
cd server
npm install
npm start
```

The local desk expects the API at `http://127.0.0.1:8787` unless `VITE_API_URL` is set. Production uses the same host as the page.

## Run the contracts

```bash
export PATH="$HOME/.foundry/bin:$PATH"
cd blockchain
forge test -vv
```

Deploy needs a local `.env` (`PRIVATE_KEY`, `AEVUM_RPC_URL`). Never commit that file.

```bash
source ../.env
forge script script/DeployAll.s.sol:DeployAll \
  --rpc-url https://rpc-test.qday.info \
  --broadcast
```

## Hackathon

| | |
|---|---|
| Challenge | [Aevum Builder Challenge #1](https://qday.io/builder-challenge) |
| Track | Payroll and Vesting |
| Chain | QDay Aevum testnet `44005` |

## Read next

1. [docs/SCOPE.md](docs/SCOPE.md)
2. [docs/architecture.md](docs/architecture.md)
3. [docs/decisions/001-qday-infra-own-contracts.md](docs/decisions/001-qday-infra-own-contracts.md)
4. [docs/DEPLOYMENTS.md](docs/DEPLOYMENTS.md)
5. [blockchain/README.md](blockchain/README.md)

## Demo film

[video/README.md](video/README.md) — a 71-second English film of the payroll desk: landing, checkout, the lock, and the worker receipt.

Work lands on `dev` via `feat/`, `fix/`, `docs/`, or `ui/`. It does not land straight on `main`.
