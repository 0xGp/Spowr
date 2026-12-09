# Employer ↔ Employee flow (no manager)

Status: in progress

## Roles

| Role | Does |
|---|---|
| Employer | Add employees (name, wallet, salary, pay dates), lock pay, stop unused |
| Employee | Checkboard → receipt → cash paycheck → ask for a loan |

## UI

1. Gate: pick Employer or Employee (local)
2. Employer desk: people list + add modal + paycheck detail
3. Employee desk: checkboard + receipt + cash / loan modal

## API

| Call | Use |
|---|---|
| `GET /payroll` | Checkboard / people list |
| `GET /stream/:id` | Receipt (+ display name) |
| `POST /stream` | Employer create (`name`, worker, amount, start, end) |
| `POST /people/:id` | Save / update display name |
| `POST /stream/:id/withdraw` | Employee cash |
| `POST /stream/:id/cancel` | Employer stop unused |
| `POST /claim/offer` | Employee ask for loan (prototype) |

Names live in `api/data/people.json` (off-chain labels). Settlement stays on Aevum.
