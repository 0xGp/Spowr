# Architecture

Aesum is a **payroll product on QDay settlement infra**. We do not wrap the QDay Payment SDK. We deploy our own contracts that hold and stream tUSD8 on Aevum.

See [ADR 001](decisions/001-qday-infra-own-contracts.md).

## Parts

| Part | Where it runs | Job |
|---|---|---|
| Employer / worker UI | Browser (`app/`) | Create funded pay run, view stream, withdraw accrued |
| Domain helpers | `lib/` | Amounts (6 decimals), stream math display, ABI wrappers |
| Payroll contracts | QDay Aevum `44005` (`blockchain/`) | Lock tUSD8, stream, withdraw, cancel unvested, manager caps |
| tUSD8 | QDay token | Settlement asset only — we do not deploy a dollar token |
| Explorer / faucet | QDay hosted | Gas (tQDAY), proof links for judges |

## Trust model

1. **Employer funds first.** Creating a pay run pulls tUSD8 into the contract; the worker can see locked funds before payday.
2. **Stream unlocks on schedule.** Accrued balance is withdrawable by the worker; unvested remains cancellable only under the clawback rule.
3. **Safety is employer-side, not the pitch.** Managers and caps stop a rogue staff key draining the vault. They are necessary; they are not why a remote contractor cares.
4. **Liquidity follows funding.** A lender (prototype) buys a claim on money that already exists in the stream — not employer default risk.

## Flow (one end-to-end)

```text
Employer wallet
    │  approve tUSD8 + createPayRun(employee, amount, start, end)
    ▼
PayrollVault / SalaryStream (Aevum)
    │  locks deposit; emits StreamCreated
    │
    ├─► Worker: accrued() ticks → withdraw()
    ├─► Anyone: explorer / events = income proof
    └─► Employer: cancel() → worker keeps accrued; unvested refunds (rule-bound)
```

## What we deliberately do not put in the first cut

| Layer | Why deferred |
|---|---|
| QDay Payment SDK `createStream` | Not shipped (Q1 2027) |
| ERC-4337 / paymaster | Addresses unpublished; not required for EOA demo |
| CoP registry | Different track and user |
| Off-chain DB | Nice for UX; settlement truth stays on-chain |

## Diagrams

Add under [diagrams/](diagrams/README.md) when the contract surface is frozen: pay-run sequence, clawback states, claim prototype.
