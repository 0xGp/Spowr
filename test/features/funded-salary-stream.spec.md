# Spec: funded salary stream

## Cases

| ID | Case | Expected |
|---|---|---|
| S1 | Create with approve | Deposit locked equals amount; StreamCreated |
| S2 | Accrue mid-stream | accrued ≈ rate × elapsed, capped at deposit |
| S3 | Withdraw | Worker receives accrued; second withdraw only new accrual |
| S4 | Cancel mid-stream | Worker gets accrued; employer gets unvested |
| S5 | Non-worker withdraw | Revert |
| S6 | Non-employer cancel | Revert |
| S7 | Bad inputs (zero addr, end ≤ start) | Revert |
| S8 | Loan offer flow | Claimant assigned to `StreamClaim` if missing, then offer created |

## Evidence

- Local: `forge test` output (attach when built)
- Aevum: tx hashes (attach when deployed)

Status: **NOT VERIFIED** (contracts not built)
