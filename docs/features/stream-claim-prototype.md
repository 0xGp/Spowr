# Feature: Stream claim prototype (liquidity)

**Status:** Built (Foundry + deployed StreamClaim)  
**Scope item:** 7

## User story

As a worker with a funded stream, I can sell a claim on accrued (or remaining stream) value at a small discount — because the money already exists on-chain.

## Framing for judges

Proof that the stream is **financeable**, not a finished lending market. No pricing oracle, no KYC, no legal credit product.

## Prerequisite

[funded-salary-stream.md](funded-salary-stream.md) must be VERIFIED on Aevum first.

## Verification

- One happy-path transfer or discount purchase of a claim in tests + one Aevum tx if time allows.
- API loan-offer flow assigns stream claimant to `StreamClaim` first when missing, then creates offer.
