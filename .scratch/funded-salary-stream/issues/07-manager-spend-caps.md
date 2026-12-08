# 07 Manager + spend caps

Status: resolved  
Type: task  
Blocked by: 06

## Goal

Employer sets a **Manager** and `maxPerStream`. Manager can create streams funded by Employer only within the cap.

## Done when

Foundry tests: setManager, create within cap, over cap reverts, non-manager reverts.

## Answer

setManager + createStreamAsManager; Foundry + live setManager tx on Aevum.
