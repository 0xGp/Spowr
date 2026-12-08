# 10 Thin HTTP API

Status: resolved  
Type: task  
Blocked by: 08

## Goal

Node API over Aevum: health, stream read, create/withdraw/cancel, manager, claim offer/buy. Server signs with local PRIVATE_KEY for demo.

## Done when

`npm test` or smoke script hits health + get stream against local/mock or live read.

## Answer

api/ Express routes; npm run smoke reads cancelled stream on Aevum.
