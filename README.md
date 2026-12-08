# Aesum

**Funded salary streams on QDay Aevum.** An employer locks tUSD8 when a pay run is created; each worker gets a stream that unlocks on a schedule. The money is visible, verifiable, and (prototype) financeable — not a promise.

Scaffolded from [0xGp/architecture-scaffold](https://github.com/0xGp/architecture-scaffold).

## Pitch

Workers are paid on promises they can’t verify or borrow against.  
Fund the salary upfront and it becomes proof, security and liquidity at once.

## Hackathon

| | |
|---|---|
| Challenge | [Aevum Builder Challenge #1](https://qday.io/builder-challenge) |
| Track | Payroll and Vesting |
| Chain | QDay Aevum testnet `44005` |
| Token | tUSD8 `0x456569838f1d43009A91ebA4263147Afd7233483` |
| Infra choice | [ADR 001](docs/decisions/001-qday-infra-own-contracts.md) — own contracts on QDay rails |

## Read first

1. [docs/SCOPE.md](docs/SCOPE.md)
2. [docs/architecture.md](docs/architecture.md)
3. [docs/decisions/001-qday-infra-own-contracts.md](docs/decisions/001-qday-infra-own-contracts.md)
4. [AGENTS.md](AGENTS.md)

## Status

| Piece | State |
|---|---|
| Scope, ADR, architecture | Written on this branch |
| Contracts | Not built yet |
| UI | Not built yet |
| Aevum deploy | NOT VERIFIED |

## Branches

Work lands on `dev` via `feat/`, `fix/`, `docs/`, `ui/`, … — never straight onto `main`.

## Not this product

Aesum is not Confirmation of Payee or an agent spend vault. That problem is neighbouring ([Parapet](https://github.com/OlatundeOlabanj/parapet)); we stay on funded payroll for remote workers.
