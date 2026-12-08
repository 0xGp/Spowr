# SCOPE

## End goal

A live Aevum demo where an employer locks tUSD8 into a pay run, a remote contractor sees a funded stream, withdraws accrued pay, and anyone can verify the stream on-chain — proving salary is a funded commitment, not a promise.

## Pitch (one line)

Workers are paid on promises they can’t verify or borrow against → fund the salary upfront and it becomes proof, security and liquidity at once.

## Lead problem

**Problem 1 — promised pay isn’t guaranteed pay** (dollar-paid remote / international contractors). Problems 2 (proof) and 3 (liquidity prototype) follow from the same funded stream.

## Hackathon

- Event: [Aevum Builder Challenge #1](https://qday.io/builder-challenge)
- Track: **Payroll and Vesting**
- Settlement: QDay Aevum testnet only (chain `44005`), tUSD8
- Deadline: submissions **11 Dec 2026, 08:00 UTC**; Demo Day 15 Dec (live attendance)

## In scope

| # | Item | Where |
|---|---|---|
| 1 | Own Solidity contracts: employer vault / pay run that locks tUSD8 | `blockchain/` |
| 2 | Per-employee salary stream: accrue, worker withdraw, cancel unvested only | `blockchain/` |
| 3 | Clear clawback rule: run creation locks funds; only unvested cancellable under defined conditions | contracts + docs |
| 4 | Minimal employer safety: manager role and/or spend cap / co-sign on creating runs | `blockchain/` |
| 5 | Thin UI: connect wallet → create funded run → worker sees stream → withdraw | `app/` |
| 6 | Verifiable proof surface: explorer links / stream id / events (income proof) | `app/` + docs |
| 7 | Optional demo slice: discount / transfer a claim on accrued (or stream) funds — labelled prototype | `blockchain/` + `app/` |
| 8 | Public repo, Aevum deploy evidence, README problem/architecture/workflow | repo root + `docs/` |
| 9 | Foundry tests for lock, accrue, withdraw, cancel, auth failures | `blockchain/` + `test/` |

## Out of scope

- Building on unpublished `@qday-io/sdk` Payment / Streaming APIs (Q1 2027)
- ERC-4337 smart accounts, bundler, paymaster as demo blockers
- Confirmation of Payee / address-poisoning shield (Parapet’s track)
- Full lending market, KYC, legal credit product
- Naira payroll as primary unit (roadmap: off-ramp only)
- Cross-border FX as the pitch
- Production audits, mainnet, real USD8

## Definition of done

A task is done only when all are true:

1. It is in scope.
2. Code has a short comment on every function: what it does, inputs, outputs, errors.
3. A test or a test spec exists and was run.
4. The feature doc and the file list are updated.
5. Evidence is attached. NOT VERIFIED is not done.

## Demo acceptance (hackathon)

VERIFIED only when all exist:

1. Contract(s) deployed on Aevum `44005` with explorer links.
2. At least one funded pay run and one worker withdraw in tUSD8 on that chain.
3. Hosted or local UI that drives that flow (or a scripted demo with clear steps).
4. README documents problem, architecture, clawback rule, and how to reproduce.
