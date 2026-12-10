# Spowr API

Thin HTTP API over Aevum `SalaryStream` + `StreamClaim`. Demo server signs with `PRIVATE_KEY` from repo-root `.env`.

## Run

```bash
cd server
cp ../.env .env   # or symlink
npm install
npm start          # http://127.0.0.1:8787
npm run smoke      # read-only chain check
```

## Routes

| Method | Path | Job |
|---|---|---|
| GET | `/health` | Config |
| GET | `/stream/:id` | Accrued + stream fields |
| GET | `/org/:employer` | Manager + cap |
| POST | `/manager` | `setManager` |
| POST | `/stream` | approve + create (or `asManager`) |
| POST | `/stream/:id/withdraw` | Withdraw |
| POST | `/stream/:id/cancel` | Cancel |
| POST | `/stream/:id/claimant` | `assignClaimant` |
| POST | `/claim/offer` | Create claim offer |
| POST | `/claim/:id/buy` | Buy offer |
| POST | `/claim/:id/collect` | Collect Accrued |
