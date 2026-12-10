import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import { getClients } from "./chain.js";
import { complete } from "./models.js";
import { createDesk } from "./passes.js";
import { readPeople, savePerson } from "./people.js";

const rootEnv = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.env");
dotenv.config({ path: rootEnv, override: true });
dotenv.config({ override: false }); // optional api/.env fills gaps only

const app = express();
app.use(cors());
app.use(express.json());
app.use((req, _res, next) => {
  const url = req.url || "";
  if (url === "/api" || url.startsWith("/api?")) req.url = `/${url.slice(4)}`;
  else if (url.startsWith("/api/")) req.url = url.slice(4) || "/";
  next();
});

const port = Number(process.env.API_PORT || 8787);
const desk = createDesk();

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

app.get("/health", async (_req, res) => {
  const { addresses, account, publicClient, abis } = getClients();
  let nextStreamId = null;
  try {
    if (addresses.streams) {
      const n = await publicClient.readContract({
        address: addresses.streams,
        abi: abis.salaryStreamAbi,
        functionName: "nextStreamId",
      });
      nextStreamId = n.toString();
    }
  } catch {
    nextStreamId = null;
  }
  res.json({
    ok: true,
    chainId: 44005,
    account: account?.address ?? null,
    streams: addresses.streams ?? null,
    claims: addresses.claims ?? null,
    token: addresses.token,
    modelPass: addresses.modelPass ?? null,
    nextStreamId,
  });
});

app.get("/v1/models", (_req, res) => {
  res.json({ models: ["guide", "echo"] });
});

app.get("/pass", async (_req, res) => {
  try {
    const { addresses, abis, publicClient, account } = getClients();
    if (!account) return res.status(503).json({ error: "PRIVATE_KEY not configured" });
    if (!addresses.modelPass) return res.status(503).json({ error: "MODEL_PASS_ADDRESS missing" });
    const expiresAt = await publicClient.readContract({
      address: addresses.modelPass,
      abi: abis.modelPassAbi,
      functionName: "expiresAt",
      args: [account.address],
    });
    const now = Math.floor(Date.now() / 1000);
    res.json({
      subscriber: account.address,
      expiresAt: expiresAt.toString(),
      active: Number(expiresAt) > now,
    });
  } catch (e) {
    res.status(400).json({ error: String(e.shortMessage || e.message || e) });
  }
});

app.post("/pass/subscribe", async (_req, res) => {
  try {
    const w = needWallet(res);
    if (!w) return;
    const { addresses, abis, publicClient } = getClients();
    if (!addresses.modelPass) return res.status(503).json({ error: "MODEL_PASS_ADDRESS missing" });
    const price = await publicClient.readContract({
      address: addresses.modelPass,
      abi: abis.modelPassAbi,
      functionName: "price",
    });
    const approveHash = await w.walletClient.writeContract({
      address: addresses.token,
      abi: abis.erc20Abi,
      functionName: "approve",
      args: [addresses.modelPass, price],
    });
    await publicClient.waitForTransactionReceipt({ hash: approveHash });
    const hash = await w.walletClient.writeContract({
      address: addresses.modelPass,
      abi: abis.modelPassAbi,
      functionName: "subscribe",
      args: [1n],
    });
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    const expiresAt = await publicClient.readContract({
      address: addresses.modelPass,
      abi: abis.modelPassAbi,
      functionName: "expiresAt",
      args: [w.account.address],
    });
    res.json({
      hash,
      status: receipt.status,
      explorer: `https://explorer-test.qday.info/tx/${hash}`,
      subscriber: w.account.address,
      expiresAt: expiresAt.toString(),
    });
  } catch (e) {
    res.status(400).json({ error: String(e.shortMessage || e.message || e) });
  }
});

app.post("/pass/key", async (_req, res) => {
  try {
    const { addresses, abis, publicClient, account } = getClients();
    if (!account) return res.status(503).json({ error: "PRIVATE_KEY not configured" });
    if (!addresses.modelPass) return res.status(503).json({ error: "MODEL_PASS_ADDRESS missing" });
    const expiresAt = await publicClient.readContract({
      address: addresses.modelPass,
      abi: abis.modelPassAbi,
      functionName: "expiresAt",
      args: [account.address],
    });
    const issued = desk.issue(account.address, Number(expiresAt), Math.floor(Date.now() / 1000));
    res.json(issued);
  } catch (e) {
    if (e.code === "pass_expired") return res.status(402).json({ error: "Pass is not active" });
    res.status(400).json({ error: String(e.shortMessage || e.message || e) });
  }
});

app.post("/v1/chat", (req, res) => {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
  try {
    const pass = desk.lookup(token, Math.floor(Date.now() / 1000));
    const content = complete(req.body?.model, req.body?.messages);
    res.json({ model: req.body.model, content, subscriber: pass.subscriber });
  } catch (e) {
    if (e.code === "unknown_key") return res.status(401).json({ error: "Unknown API key" });
    if (e.code === "pass_expired") return res.status(401).json({ error: "Pass is not active" });
    if (e.code === "unknown_model") return res.status(400).json({ error: "Unknown model" });
    return res.status(400).json({ error: "Bad request" });
  }
});

async function loadStream(id) {
  const { addresses, publicClient, abis } = getClients();
  const sid = BigInt(id);
  const s = await publicClient.readContract({
    address: addresses.streams,
    abi: abis.salaryStreamAbi,
    functionName: "streams",
    args: [sid],
  });
  // Empty stream slot (no worker) — treat as missing
  if (!s[1] || s[1] === "0x0000000000000000000000000000000000000000") {
    const err = new Error("Paycheck not found");
    err.status = 404;
    throw err;
  }
  let accrued = 0n;
  let withdrawable = 0n;
  let claimant = "0x0000000000000000000000000000000000000000";
  try {
    accrued = await publicClient.readContract({
      address: addresses.streams,
      abi: abis.salaryStreamAbi,
      functionName: "accrued",
      args: [sid],
    });
    withdrawable = await publicClient.readContract({
      address: addresses.streams,
      abi: abis.salaryStreamAbi,
      functionName: "withdrawable",
      args: [sid],
    });
    claimant = await publicClient.readContract({
      address: addresses.streams,
      abi: abis.salaryStreamAbi,
      functionName: "claimant",
      args: [sid],
    });
  } catch {
    // cancelled / edge: still return core stream fields
  }
  const people = readPeople();
  const meta = people[String(id)] || {};
  return {
    streamId: String(id),
    name: meta.name || `Person #${id}`,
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
  };
}

app.get("/payroll", async (_req, res) => {
  try {
    const addresses = needStreams(res);
    if (!addresses) return;
    const { publicClient, abis } = getClients();
    const nextId = await publicClient.readContract({
      address: addresses.streams,
      abi: abis.salaryStreamAbi,
      functionName: "nextStreamId",
    });
    const last = Number(nextId);
    const people = [];
    for (let id = 1; id <= last; id += 1) {
      try {
        const row = await loadStream(id);
        people.push({
          streamId: row.streamId,
          name: row.name,
          worker: row.worker,
          employer: row.employer,
          deposit: row.deposit,
          accrued: row.accrued,
          withdrawable: row.withdrawable,
          start: row.start,
          end: row.end,
          cancelled: row.cancelled,
          status: row.cancelled
            ? "Stopped"
            : Number(row.withdrawable) > 0
              ? "Ready to cash"
              : "Earning",
        });
      } catch {
        // skip empty ids
      }
    }
    res.json({ count: people.length, people });
  } catch (e) {
    res.status(400).json({ error: String(e.shortMessage || e.message || e) });
  }
});

app.get("/stream/:id", async (req, res) => {
  try {
    needStreams(res);
    const row = await loadStream(req.params.id);
    res.json(row);
  } catch (e) {
    res.status(e.status || 400).json({ error: String(e.shortMessage || e.message || e) });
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
    const { worker, amount, start, end, asManager, employer, name } = req.body || {};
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
    const streamId = nextId.toString();
    savePerson(streamId, { name, worker });
    res.json({
      approveHash: hashApprove,
      hash,
      streamId,
      name: name || `Person #${streamId}`,
      status: receipt.status,
      explorer: `https://explorer-test.qday.info/tx/${hash}`,
    });
  } catch (e) {
    res.status(400).json({ error: String(e.shortMessage || e.message || e) });
  }
});

app.post("/people/:id", (req, res) => {
  const { name, worker } = req.body || {};
  if (!name) return res.status(400).json({ error: "name required" });
  const saved = savePerson(req.params.id, { name, worker });
  res.json({ streamId: req.params.id, ...saved });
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
    const sid = BigInt(streamId);
    const stream = await publicClient.readContract({
      address: addresses.streams,
      abi: abis.salaryStreamAbi,
      functionName: "streams",
      args: [sid],
    });
    if (!stream[1] || stream[1] === "0x0000000000000000000000000000000000000000") {
      return res.status(404).json({ error: "Paycheck not found" });
    }
    let assignClaimantHash = null;
    const currentClaimant = await publicClient.readContract({
      address: addresses.streams,
      abi: abis.salaryStreamAbi,
      functionName: "claimant",
      args: [sid],
    });
    if (String(currentClaimant).toLowerCase() !== String(addresses.claims).toLowerCase()) {
      assignClaimantHash = await w.walletClient.writeContract({
        address: addresses.streams,
        abi: abis.salaryStreamAbi,
        functionName: "assignClaimant",
        args: [sid, addresses.claims],
      });
      await publicClient.waitForTransactionReceipt({ hash: assignClaimantHash });
    }
    const hash = await w.walletClient.writeContract({
      address: addresses.claims,
      abi: abis.streamClaimAbi,
      functionName: "createOffer",
      args: [sid, BigInt(price)],
    });
    await publicClient.waitForTransactionReceipt({ hash });
    res.json({
      hash,
      assignClaimantHash,
      explorer: `https://explorer-test.qday.info/tx/${hash}`,
    });
  } catch (e) {
    const raw = String(e.shortMessage || e.message || e);
    if (raw.includes("0x550cde66")) {
      return res.status(400).json({
        error:
          "Claimant is missing on this paycheck. Assign claimant first, then retry the loan request.",
      });
    }
    res.status(400).json({ error: raw });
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

export default app;

if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`Spowr API on http://127.0.0.1:${port}`);
  });
}
