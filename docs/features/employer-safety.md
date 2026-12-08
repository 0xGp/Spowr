# Feature: Employer safety (manager / caps)

**Status:** Built (Foundry + Aevum setManager)  
**Scope item:** 4

## User story

As an employer, I can let a manager create pay runs without giving them unlimited drain rights on the vault.

## Behaviour (minimum for demo)

- Owner (employer) can set a manager address and/or a max per-run amount.
- Creating a run above the cap requires owner co-sign or reverts.
- Safety layer is secondary in the pitch; still required for judge “Safety, trust and controls”.

## Verification

- Foundry: manager within cap succeeds; over cap fails without owner; revoke manager.

## Note

Do not expand into Parapet-style payee registry or agent red-team corpus unless scope changes.
