# 11 Spowr dashboard UI

Status: resolved  
Type: task  
Blocked by: 10

## Goal

Dashboard UI matching PrivacyCore / Skymetrics pattern: light canvas, pill nav, KPI cards, stream actions, activity table. Wired to API + Aevum reads.

## Done when

- `web/` runs locally
- Loads stream KPIs from API
- Create / withdraw / cancel actions work when API has key
- Browser smoke / screenshot VERIFIED

## Answer

web/ Vite React dashboard (PrivacyCore/Skymetrics pattern). Live API KPIs for stream 1. Browser smoke + `npm run build` OK. Dev: http://127.0.0.1:5173
