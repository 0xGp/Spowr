/** Read-only smoke: direct chain read. */
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { getClients } from "./chain.js";

dotenv.config({
  path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.env"),
  override: true,
});

const { publicClient, addresses, abis, account } = getClients();
console.log("account", account?.address ?? null);
console.log("streams", addresses.streams);
console.log("claims", addresses.claims);

if (!addresses.streams) {
  console.error("SALARY_STREAM_ADDRESS missing");
  process.exit(1);
}

const nextId = await publicClient.readContract({
  address: addresses.streams,
  abi: abis.salaryStreamAbi,
  functionName: "nextStreamId",
});
console.log("nextStreamId", nextId.toString());

if (nextId > 0n) {
  const id = nextId; // last created
  const s = await publicClient.readContract({
    address: addresses.streams,
    abi: abis.salaryStreamAbi,
    functionName: "streams",
    args: [id],
  });
  console.log("lastStream", {
    id: id.toString(),
    employer: s[0],
    worker: s[1],
    deposit: s[2].toString(),
    cancelled: s[6],
  });
}

console.log("smoke_ok");
