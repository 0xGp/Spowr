# blockchain/

Foundry project for Aesum payroll contracts on **QDay Aevum** (Shanghai EVM, chain `44005`).

## Infra (given)

| | |
|---|---|
| RPC | `https://rpc-test.qday.info` |
| tUSD8 | `0x456569838f1d43009A91ebA4263147Afd7233483` |
| Gas | tQDAY |

## Product (ours)

Contracts to add under `src/` when `feat/salary-stream` starts:

- Funded stream create / accrue / withdraw / cancel unvested
- Employer manager / cap controls

Do not vendor QDay Payment SDK. See [ADR 001](../docs/decisions/001-qday-infra-own-contracts.md).

## Not here yet

Foundry init, contracts, and deploy scripts land on a `feat/` branch after this docs cut.
