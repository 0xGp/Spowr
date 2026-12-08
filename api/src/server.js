import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import { getClients } from "./chain.js";

const rootEnv = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.env");
dotenv.config({ path: rootEnv, override: true });
dotenv.config({ override: false }); // optional api/.env fills gaps only

const app = express();
app.use(cors());
app.use(express.json());

const port = Number(process.env.API_PORT || 8787);

function needWallet(res) {
  const { walletClient, account } = getClients();
  if (!walletClient || !account) {
    res.status(503).json({ error: "PRIVATE_KEY not configured" });
    return null;
  }
  return { walletClient, account };
}

function needStreams(res) {
  const { addresses } = getClients();
  if (!addresses.streams) {
    res.status(503).json({ error: "SALARY_STREAM_ADDRESS missing" });
    return null;
  }
  return addresses;
}

app.get("/health", (_req, res) => {
  const { addresses, account } = getClients();
  res.json({
    ok: true,
    chainId: 44005,
    account: account?.address ?? null,
    streams: addresses.streams ?? null,
    claims: addresses.claims ?? null,
    token: addresses.token,
  });
});

app.get("/stream/:id", async (req, res) => {
  try {
    const addresses = needStreams(res);
    if (!addresses) return;
    const { publicClient, abis } = getClients();
    const id = BigInt(req.params.id);
    const s = await publicClient.readContract({
      address: addresses.streams,
      abi: abis.salaryStreamAbi,
      functionName: "streams",
      args: [id],
    });
    const accrued = await publicClient.readContract({
      address: addresses.streams,
      abi: abis.salaryStreamAbi,
      functionName: "accrued",
      args: [id],
    });
    const withdrawable = await publicClient.readContract({
      address: addresses.streams,
      abi: abis.salaryStreamAbi,
      functionName: "withdrawable",
      args: [id],
    });
    const claimant = await publicClient.readContract({
      address: addresses.streams,
      abi: abis.salaryStreamAbi,
      functionName: "claimant",
      args: [id],
    });
    res.json({
      streamId: id.toString(),
      employer: s[0],
      worker: s[1],
      deposit: s[2].toString(),
      withdrawn: s[3].toString(),
      start: Number(s[4]),
      end: Number(s[5]),
      cancelled: s[6],
      accrued: accrued.toString(),
      withdrawable: withdrawable.toString(),
      claimant,
      explorer: `https://explorer-test.qday.info/address/${addresses.streams}`,
    });
  } catch (e) {
    res.status(400).json({ error: String(e.shortMessage || e.message || e) });
  }
});

app.get("/org/:employer", async (req, res) => {
  try {
    const addresses = needStreams(res);
    if (!addresses) return;
    const { publicClient, abis } = getClients();
    const org = await publicClient.readContract({
      address: addresses.streams,
      abi: abis.salaryStreamAbi,
      functionName: "orgs",
      args: [req.params.employer],
    });
    res.json({
      employer: req.params.employer,
      manager: org[0],
      maxPerStream: org[1].toString(),
    });
  } catch (e) {
    res.status(400).json({ error: String(e.shortMessage || e.message || e) });
  }
});

app.post("/manager", async (req, res) => {
  try {
    const w = needWallet(res);
    if (!w) return;
    const addresses = needStreams(res);
    if (!addresses) return;
    const { manager, maxPerStream } = req.body || {};
    if (!manager || maxPerStream == null) {
      return res.status(400).json({ error: "manager and maxPerStream required" });
    }
    const { abis } = getClients();
    const hash = await w.walletClient.writeContract({
      address: addresses.streams,
      abi: abis.salaryStreamAbi,
      functionName: "setManager",
      args: [manager, BigInt(maxPerStream)],
    });
    res.json({ hash, explorer: `https://explorer-test.qday.info/tx/${hash}` });
  } catch (e) {
    res.status(400).json({ error: String(e.shortMessage || e.message || e) });
  }
});

app.post("/stream", async (req, res) => {
  try {
    const w = needWallet(res);
    if (!w) return;
    const addresses = needStreams(res);
    if (!addresses) return;
    const { worker, amount, start, end, asManager, employer } = req.body || {};
    if (!worker || !amount || !start || !end) {
      return res.status(400).json({ error: "worker, amount, start, end required" });
    }
    const { publicClient, abis } = getClients();
    // Ensure allowance
    const hashApprove = await w.walletClient.writeContract({
      address: addresses.token,
      abi: abis.erc20Abi,
      functionName: "approve",
      args: [addresses.streams, BigInt(amount)],
    });
    await publicClient.waitForTransactionReceipt({ hash: hashApprove });

    let hash;
    if (asManager) {
      if (!employer) return res.status(400).json({ error: "employer required for asManager" });
      hash = await w.walletClient.writeContract({
        address: addresses.streams,
        abi: abis.salaryStreamAbi,
        functionName: "createStreamAsManager",
        args: [employer, worker, BigInt(amount), BigInt(start), BigInt(end)],
      });
    } else {
      hash = await w.walletClient.writeContract({
        address: addresses.streams,
        abi: abis.salaryStreamAbi,
        functionName: "createStream",
        args: [worker, BigInt(amount), BigInt(start), BigInt(end)],
      });
    }
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    const nextId = await publicClient.readContract({
      address: addresses.streams,
      abi: abis.salaryStreamAbi,
      functionName: "nextStreamId",
    });
    res.json({
      approveHash: hashApprove,
      hash,
      streamId: nextId.toString(),
      status: receipt.status,
      explorer: `https://explorer-test.qday.info/tx/${hash}`,
    });
  } catch (e) {
    res.status(400).json({ error: String(e.shortMessage || e.message || e) });
  }
});

app.post("/stream/:id/withdraw", async (req, res) => {
  try {
    const w = needWallet(res);
    if (!w) return;
    const addresses = needStreams(res);
    if (!addresses) return;
    const { abis, publicClient } = getClients();
    const hash = await w.walletClient.writeContract({
      address: addresses.streams,
      abi: abis.salaryStreamAbi,
      functionName: "withdraw",
      args: [BigInt(req.params.id)],
    });
    await publicClient.waitForTransactionReceipt({ hash });
    res.json({ hash, explorer: `https://explorer-test.qday.info/tx/${hash}` });
  } catch (e) {
    res.status(400).json({ error: String(e.shortMessage || e.message || e) });
  }
});

app.post("/stream/:id/cancel", async (req, res) => {
  try {
    const w = needWallet(res);
    if (!w) return;
    const addresses = needStreams(res);
    if (!addresses) return;
    const { abis, publicClient } = getClients();
    const hash = await w.walletClient.writeContract({
      address: addresses.streams,
      abi: abis.salaryStreamAbi,
      functionName: "cancel",
      args: [BigInt(req.params.id)],
    });
    await publicClient.waitForTransactionReceipt({ hash });
    res.json({ hash, explorer: `https://explorer-test.qday.info/tx/${hash}` });
  } catch (e) {
    res.status(400).json({ error: String(e.shortMessage || e.message || e) });
  }
});

app.post("/stream/:id/claimant", async (req, res) => {
  try {
    const w = needWallet(res);
    if (!w) return;
    const addresses = needStreams(res);
    if (!addresses) return;
    const { claimant } = req.body || {};
    if (!claimant) return res.status(400).json({ error: "claimant required" });
    const { abis, publicClient } = getClients();
    const hash = await w.walletClient.writeContract({
      address: addresses.streams,
      abi: abis.salaryStreamAbi,
      functionName: "assignClaimant",
      args: [BigInt(req.params.id), claimant],
    });
    await publicClient.waitForTransactionReceipt({ hash });
    res.json({ hash, explorer: `https://explorer-test.qday.info/tx/${hash}` });
  } catch (e) {
    res.status(400).json({ error: String(e.shortMessage || e.message || e) });
  }
});

app.post("/claim/offer", async (req, res) => {
  try {
    const w = needWallet(res);
    if (!w) return;
    const { addresses, abis, publicClient } = getClients();
    if (!addresses.claims) return res.status(503).json({ error: "STREAM_CLAIM_ADDRESS missing" });
    const { streamId, price } = req.body || {};
    if (streamId == null || price == null) {
      return res.status(400).json({ error: "streamId and price required" });
    }
    const hash = await w.walletClient.writeContract({
      address: addresses.claims,
      abi: abis.streamClaimAbi,
      functionName: "createOffer",
      args: [BigInt(streamId), BigInt(price)],
    });
    await publicClient.waitForTransactionReceipt({ hash });
    res.json({ hash, explorer: `https://explorer-test.qday.info/tx/${hash}` });
  } catch (e) {
    res.status(400).json({ error: String(e.shortMessage || e.message || e) });
  }
});

app.post("/claim/:id/buy", async (req, res) => {
  try {
    const w = needWallet(res);
    if (!w) return;
    const { addresses, abis, publicClient } = getClients();
    if (!addresses.claims) return res.status(503).json({ error: "STREAM_CLAIM_ADDRESS missing" });
    const hash = await w.walletClient.writeContract({
      address: addresses.claims,
      abi: abis.streamClaimAbi,
      functionName: "buy",
      args: [BigInt(req.params.id)],
    });
    await publicClient.waitForTransactionReceipt({ hash });
    res.json({ hash, explorer: `https://explorer-test.qday.info/tx/${hash}` });
  } catch (e) {
    res.status(400).json({ error: String(e.shortMessage || e.message || e) });
  }
});

app.post("/claim/:id/collect", async (req, res) => {
  try {
    const w = needWallet(res);
    if (!w) return;
    const { addresses, abis, publicClient } = getClients();
    if (!addresses.claims) return res.status(503).json({ error: "STREAM_CLAIM_ADDRESS missing" });
    const hash = await w.walletClient.writeContract({
      address: addresses.claims,
      abi: abis.streamClaimAbi,
      functionName: "collect",
      args: [BigInt(req.params.id)],
    });
    await publicClient.waitForTransactionReceipt({ hash });
    res.json({ hash, explorer: `https://explorer-test.qday.info/tx/${hash}` });
  } catch (e) {
    res.status(400).json({ error: String(e.shortMessage || e.message || e) });
  }
});

app.listen(port, () => {
  console.log(`Spowr API on http://127.0.0.1:${port}`);
});
