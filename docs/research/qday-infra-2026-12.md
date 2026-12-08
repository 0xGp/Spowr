# Research: QDay developer surface (8 Dec 2026)

Sources checked:

- https://wiki.qday.info/Knowledge/technical/developer-guide/getting-started/
- https://wiki.qday.info/Knowledge/technical/developer-guide/payment-development/
- https://wiki.qday.info/Knowledge/technical/developer-guide/erc-4337-development/
- https://wiki.qday.info/Knowledge/category/technical-documentation
- https://qday.io/official-links
- https://qday.io/builder-challenge
- https://github.com/qday-io/aevum-starter-kit

## What is usable today

| Asset | Status | Aesum use |
|---|---|---|
| Aevum RPC / chain `44005` | Live | Required settlement |
| tQDAY faucet | Live | Gas |
| tUSD8 ERC-20 | Deployed, official address | Payroll asset |
| Explorer | Live | Judge proof |
| Foundry / Hardhat / viem / wagmi | Work unchanged | Build stack |
| Starter-kit `Checkout` | Live pattern for one-shot pay | Learn patterns only; not our product |

## What is not ready for our deadline

| Asset | Wiki status | Risk if we depend on it |
|---|---|---|
| `@qday-io/sdk` / CLI | Coming Q1 2027 | Blocked |
| Payment SDK `createStream` / invoice / subscription | Planned API samples | Cannot ship demo on it |
| ERC-4337 EntryPoint / bundler / paymaster addresses | “Will be published” | Cannot hard-require AA UX |
| Mainnet USD8 / payment network | Q1 2027 | Out of scope |

## Implication

**Use infra, invent product.** Same conclusion as ADR 001.

## Competitor note (same hackathon)

Parapet solves Confirmation of Payee + agent caps. Different track, different hero user. Do not divert Aesum into CoP polish.
