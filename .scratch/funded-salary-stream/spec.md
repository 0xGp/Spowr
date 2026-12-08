# Spec: Funded Salary Stream

Status: ready-for-agent

## Problem Statement

Remote **Workers** are paid on promises. An **Employer** may pay late, partially, or not at all, and the **Worker** cannot see whether the money exists. They also cannot show verifiable income. Cross-border fee products already attack FX; this product attacks the promise itself.

## Solution

An **Employer** creates a **Pay Run** that locks a **Deposit** of tUSD8 on QDay Aevum. Each **Worker** receives a **Salary Stream**. **Accrued** funds unlock on schedule and can be **Withdraw**n. **Cancel** returns only **Unvested** to the **Employer** (**Clawback Rule**). Events and explorer links are the income proof. A **Stream Claim** prototype may follow later; it is not required for the first vertical slice.

## User Stories

1. As an **Employer**, I want to create a **Pay Run** that locks tUSD8 for a **Worker**, so that pay is a funded commitment, not a promise.
2. As an **Employer**, I want the full **Deposit** pulled at create time, so the **Worker** can see the money exists immediately.
3. As a **Worker**, I want to see my **Salary Stream** and current **Accrued** amount, so I know what I can take.
4. As a **Worker**, I want to **Withdraw** **Accrued** funds at any time after start, so I am not stuck on the **Employer**'s payday.
5. As a **Worker**, I want repeated **Withdraw**s to only pay newly **Accrued** amounts, so I cannot double-take.
6. As an **Employer**, I want to **Cancel** a **Salary Stream**, so I can stop future accrual if the engagement ends.
7. As a **Worker**, I want to keep everything **Accrued** when the **Employer** cancels, so **Cancel** is not a full clawback of earned pay.
8. As an **Employer**, I want **Unvested** returned on **Cancel**, so I do not forfeit money that was never earned.
9. As a stranger (landlord, lender, judge), I want explorer-verifiable events for create / withdraw / cancel, so income and settlement are checkable without screenshots.
10. As an **Employer**, I want bad inputs (zero address, zero amount, end ≤ start) to revert, so I cannot create broken streams.
11. As a **Worker**, I want non-workers blocked from **Withdraw**, so my stream cannot be drained by others.
12. As an **Employer**, I want only the stream's **Employer** able to **Cancel**, so outsiders cannot end my run.
13. As an **Employer**, I want a **Manager** able to create runs only within a cap (follow-on), so a staff key cannot empty the treasury.
14. As a hackathon judge, I want the flow on Aevum chain `44005` with official tUSD8, so settlement counts for the challenge.
15. As a **Worker**, I may later want a **Stream Claim** at a discount (follow-on), so liquidity is shown as a prototype only after the funded stream works.

## Implementation Decisions

- **Own contracts on QDay infra** (ADR 001): do not call unpublished `@qday-io/sdk` Payment APIs; settle with official tUSD8 on Aevum `44005`.
- **Single primary module for slice 1:** one `SalaryStream` (or equivalently named) contract exposing create / accrued view / withdraw / cancel. Split vault vs stream only if create-time caps need a separate holder — default is one contract for speed.
- **Accrual:** linear from `start` to `end` over the **Deposit**; `accrued = deposit * elapsed / duration`, capped at deposit; before start = 0; after end = deposit.
- **Clawback Rule:** no employer withdraw of locked stream funds except **Cancel** of **Unvested**; **Worker** always retains **Accrued** on cancel.
- **Token:** tUSD8, 6 decimals; pull via `transferFrom` after approve (permit/EIP-3009 optional later).
- **EVM:** Shanghai (`foundry.toml`), matching Aevum.
- **UI / Manager / Stream Claim:** out of this ticket set; separate features after the contract seam is green and deployed.

## Testing Decisions

- Good tests verify external behaviour through the contract's public interface only (create, views, withdraw, cancel, auth failures). No assertions on private helpers.
- **Seam under test (agreed for this feature):** the `SalaryStream` contract public ABI as exercised by Foundry tests against a local/forked ERC-20 standing in for tUSD8 (and later against Aevum fork or live).
- Prefer vertical slices: one failing test → minimal implementation → next test (TDD skill).
- Prior art: none in-repo yet; mirror patterns from QDay starter-kit Foundry style where helpful.
- Spec cases also listed in `test/features/funded-salary-stream.spec.md` (S1–S7).

## Out of Scope

- ERC-4337, paymaster, QDay Payment SDK streams
- Confirmation of Payee / agent spend vaults
- Full lending market, KYC, naira payroll
- Production UI polish (thin demo UI is a later ticket)
- Manager caps and **Stream Claim** (scheduled after core stream VERIFIED)

## Further Notes

- Deadline: submit by 11 Dec 2026 08:00 UTC; Demo Day 15 Dec live for top 5.
- Pitch lead: Problem 1 (promised pay isn't guaranteed); proof and liquidity follow from the same lock.
- Glossary terms in `GLOSSARY.md` are mandatory in tickets and tests.
