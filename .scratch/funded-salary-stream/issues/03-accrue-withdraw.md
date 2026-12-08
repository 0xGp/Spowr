# 03 Accrue and Withdraw (TDD)

Status: resolved  
Type: task  
Blocked by: 02

## Goal

**Accrued** grows with time; **Worker** can **Withdraw**; second withdraw only new accrual. Cases S2–S3, S5.

## Done when

- Tests cover mid-stream accrued, withdraw, double-withdraw, non-worker revert
- `forge test` green for this slice

## Spec

`.scratch/funded-salary-stream/spec.md` — stories 3–5, 11

## Answer

Linear accrued + withdraw + NotWorker.
Evidence: `forge test` 9 passed (2026-12-08).
