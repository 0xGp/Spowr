# Spowr web

Employer / employee payroll desks for funded salary on QDay Aevum.

## Roles

- **Employer** — add employees (name, wallet, salary, pay dates), lock pay, stop unused
- **Employee** — checkboard → receipt → cash paycheck → ask for a loan

No manager desk.

## Run

```bash
cd ../api && npm start
cd ../web && npm install && npm run dev
# http://127.0.0.1:5173
```

Optional: `VITE_API_URL=http://127.0.0.1:8787`
