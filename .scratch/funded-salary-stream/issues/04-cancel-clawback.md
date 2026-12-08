# 04 Cancel and Clawback Rule (TDD)

Status: ready-for-agent  
Type: task  
Blocked by: 03

## Goal

**Cancel** pays **Worker** **Accrued** and returns **Unvested** to **Employer**; only employer cancels; bad inputs revert. S4, S6, S7.

## Done when

- Tests prove Clawback Rule split and auth
- `forge test` full suite green

## Spec

`.scratch/funded-salary-stream/spec.md` — stories 6–8, 10, 12
