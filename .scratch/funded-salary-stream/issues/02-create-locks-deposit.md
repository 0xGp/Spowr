# 02 Create locks Deposit (TDD)

Status: ready-for-agent  
Type: task  
Blocked by: 01

## Goal

**Employer** creates a **Salary Stream**; **Deposit** is pulled and locked. Red → green for S1.

## Done when

- Test: create locks exact amount; emits create event
- Non-TDD extras not added
- `forge test` passes for this slice

## Spec

`.scratch/funded-salary-stream/spec.md` — stories 1–2, case S1
