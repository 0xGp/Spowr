# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root
- **`docs/decisions/`**: Aesum ADRs live here (scaffold convention). Treat each accepted decision as an ADR. Read decisions that touch the area you're about to work in — especially `001-qday-infra-own-contracts.md`.
- **`docs/SCOPE.md`**: in / out of scope and demo acceptance

If `GLOSSARY.md` is missing, **proceed silently**. The `/domain-modeling` skill creates it lazily when terms get resolved.

## File structure

Single-context repo:

```
/
├── GLOSSARY.md
├── docs/
│   ├── SCOPE.md
│   ├── decisions/          ← ADRs (Aesum uses this path, not docs/adr/)
│   └── agents/             ← issue tracker, triage, domain consumer rules
├── .scratch/               ← specs and tickets
└── blockchain/             ← contracts (when built)
```

Do **not** create a parallel `docs/adr/` unless the owner asks. Point skills at `docs/decisions/`.

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `GLOSSARY.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing decision in `docs/decisions/`, surface it explicitly rather than silently overriding:

> _Contradicts ADR 001 (own contracts on QDay infra), but worth reopening because…_
