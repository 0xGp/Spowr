# 01 Foundry scaffold on Aevum settings

Status: resolved  
Type: task  
Blocked by:

## Goal

Initialise Foundry under `blockchain/` with Shanghai EVM, tUSD8 address constant, and a failing placeholder test path ready for TDD.

## Done when

- `forge build` works
- `evm_version = "shanghai"` set
- README notes RPC / tUSD8 / chain id
- Evidence: command output in comments or linked log

## Spec

`.scratch/funded-salary-stream/spec.md`

## Answer

Foundry under blockchain/ with shanghai; forge build+test green.
Evidence: `forge test` 9 passed (2026-12-08).
