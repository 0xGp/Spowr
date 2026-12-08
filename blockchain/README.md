# Aesum / Spowr — blockchain

Funded **Salary Stream** contracts for QDay Aevum testnet.

## Network

| | |
|---|---|
| Chain ID | `44005` |
| RPC | `https://rpc-test.qday.info` |
| Explorer | `https://explorer-test.qday.info` |
| tUSD8 | `0x456569838f1d43009A91ebA4263147Afd7233483` (6 decimals) |
| EVM | Shanghai (`foundry.toml`) |

## Commands

```bash
export PATH="$HOME/.foundry/bin:$PATH"
forge build
forge test -vv
```

## Contracts

- `SalaryStream` — create / accrued / withdraw / cancel (Clawback Rule)
- `Aevum` — official chain/token constants

## Deploy (needs owner key + faucet funds)

```bash
source ../.env   # PRIVATE_KEY, AEVUM_RPC_URL — never commit
forge script script/DeploySalaryStream.s.sol:DeploySalaryStream \
  --rpc-url https://rpc-test.qday.info \
  --broadcast
```
