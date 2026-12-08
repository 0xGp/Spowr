# Spowr web dashboard

PrivacyCore / Skymetrics-style light SaaS dashboard for funded salary streams.

## Run

API must be up first (`cd ../api && npm start`).

```bash
cd web
npm install
npm run dev
# http://127.0.0.1:5173
```

Optional: `VITE_API_URL=http://127.0.0.1:8787`

## Verified

- Loads live stream #1 KPIs from API (Aevum)
- Tabs: Dashboard, Streams, Claims, Manager
- `npm run build` succeeds
