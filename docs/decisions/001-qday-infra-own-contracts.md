# ADR 001: Use QDay chain infra; ship our own payroll contracts

**Status:** Accepted

## Context

Aesum must run on QDay Aevum testnet (chain `44005`) with tUSD8 for the Aevum Builder Challenge. The debate was:

1. **Build into their product layer** — QDay Payment SDK streams/invoices, ERC-4337 session keys, starter-kit `Checkout`, paymaster/bundler.
2. **Create our own payroll contracts** that settle on their chain using their token and RPC.

What the wiki says today ([Getting Started](https://wiki.qday.info/Knowledge/technical/developer-guide/getting-started/), [Payment Development](https://wiki.qday.info/Knowledge/technical/developer-guide/payment-development/), [ERC-4337](https://wiki.qday.info/Knowledge/technical/developer-guide/erc-4337-development/)):

- `@qday-io/sdk` and CLI are **Coming Q1 2027** — not on npm.
- Payment APIs (`createStream`, `createInvoice`, subscriptions, webhooks) are **planned samples**, not a live product you can call.
- ERC-4337 / agent session keys / stablecoin paymaster are described as live on testnet, but **EntryPoint, bundler, and paymaster addresses are still “will be published”**.
- What is solid today: EVM tools → `https://rpc-test.qday.info`, faucet, explorer, tUSD8 at `0x456569838f1d43009A91ebA4263147Afd7233483`, and the community [aevum-starter-kit](https://github.com/qday-io/aevum-starter-kit) `Checkout` (one-shot order payment, not payroll).

Our product needs a **funded pay run → per-employee stream → withdraw / cancel unvested → optional claim prototype**. `Checkout` does not model that. Waiting on the Q1 2027 SDK loses the Dec 11 deadline.

## Decision

**Create our own Solidity payroll contracts on Aevum. Use QDay only as settlement infra.**

| Use from QDay (infra) | Build ourselves (product) |
|---|---|
| Chain ID `44005`, RPC, explorer | `PayrollVault` — employer deposits, manager roles, caps, co-sign |
| Gas token tQDAY + faucet | `SalaryStream` — funded stream, accrual, worker withdraw, cancel unvested |
| tUSD8 ERC-20 (6 decimals; permit / EIP-3009 if useful) | Payslip / stream events as verifiable income proof |
| Foundry / Hardhat / viem / wagmi as on any EVM | Thin web demo: create run → see stream → withdraw |
| Optional: starter-kit patterns (approve + pay, gasless relay later) | Optional prototype: transferable claim on accrued balance (lender demo) |

**Do not depend on for the hackathon demo:** `@qday-io/sdk`, Payment SDK streams, ERC-4337 EntryPoint/bundler/paymaster, x402, or extending `Checkout` into payroll.

## Consequences

**Easier**

- One end-to-end flow we control and can prove on-chain before Dec 11.
- Pitch stays on Payroll and Vesting, not “wrapper around Checkout”.
- Clear clawback rule lives in our contract: funds locked when a run is created; only unvested amounts cancellable under defined conditions.

**Must not do**

- Do not block shipping on unpublished QDay payment or AA addresses.
- Do not rebuild Confirmation of Payee / agent-spend vaults (Parapet’s lane).
- Do not treat naira rails, full lending market, or ERC-4337 UX as in-scope for the first demo.
- Do not settle on another chain and call it Aevum traffic — judges require Aevum testnet settlement.
