# Feature: Funded salary stream

**Status:** Specified, not built  
**Scope items:** 1–6, 9

## User story

As a remote contractor paid in dollars, I can see that my next pay is already locked in tUSD8, watch it accrue, and withdraw what I have earned — without trusting a screenshot or an employer promise.

## Behaviour

1. Employer approves tUSD8 and creates a pay run (employee address, total amount, start, end).
2. Contract pulls and locks the full deposit.
3. Accrued amount grows linearly from start to end (or per agreed schedule).
4. Employee withdraws accrued − already withdrawn.
5. Employer may cancel: employee keeps accrued; unvested returns to employer (only path for clawback).
6. Events expose stream id, amounts, and parties for explorer verification.

## Money rules (must not change without owner)

- Deposit is locked at create; employer cannot withdraw locked stream funds except via cancel of **unvested**.
- Employee cannot withdraw more than accrued.
- Wrong caller on withdraw / cancel reverts.
- Zero address / zero amount / end ≤ start revert.

## Verification

- Foundry: create locks exact deposit; accrue; withdraw; cancel split; auth failures.
- Aevum: explorer txs for create + withdraw (VERIFIED only with hashes).

## Out of this feature

Lender NFT market, naira off-ramp, CoP, ERC-4337.
