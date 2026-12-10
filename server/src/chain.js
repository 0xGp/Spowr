import {
  createPublicClient,
  createWalletClient,
  http,
  defineChain,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import {
  erc20Abi,
  modelPassAbi,
  salaryStreamAbi,
  streamClaimAbi,
} from "./abi.js";

export const aevum = defineChain({
  id: 44005,
  name: "QDay Aevum Testnet",
  nativeCurrency: { name: "tQDAY", symbol: "tQDAY", decimals: 18 },
  rpcUrls: { default: { http: [process.env.AEVUM_RPC_URL || "https://rpc-test.qday.info"] } },
  blockExplorers: {
    default: { name: "Aevum", url: "https://explorer-test.qday.info" },
  },
});

function normalizePk(pk) {
  if (!pk) return null;
  return pk.startsWith("0x") ? pk : `0x${pk}`;
}

export function getClients() {
  const rpc = process.env.AEVUM_RPC_URL || "https://rpc-test.qday.info";
  const publicClient = createPublicClient({ chain: aevum, transport: http(rpc) });
  const pk = normalizePk(process.env.PRIVATE_KEY);
  let walletClient = null;
  let account = null;
  if (pk) {
    account = privateKeyToAccount(pk);
    walletClient = createWalletClient({
      account,
      chain: aevum,
      transport: http(rpc),
    });
  }
  return {
    publicClient,
    walletClient,
    account,
    addresses: {
      token: process.env.TUSD8_ADDRESS || "0x456569838f1d43009A91ebA4263147Afd7233483",
      streams: process.env.SALARY_STREAM_ADDRESS,
      claims: process.env.STREAM_CLAIM_ADDRESS,
      modelPass: process.env.MODEL_PASS_ADDRESS,
    },
    abis: { erc20Abi, salaryStreamAbi, streamClaimAbi, modelPassAbi },
  };
}
