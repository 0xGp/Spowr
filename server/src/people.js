import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import seed from "../data/people.json" with { type: "json" };

const dir = path.dirname(fileURLToPath(import.meta.url));
const file = process.env.VERCEL
  ? path.join("/tmp", "spowr-people.json")
  : path.join(dir, "../data/people.json");

function ensure() {
  const folder = path.dirname(file);
  try {
    if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true });
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, `${JSON.stringify(seed, null, 2)}\n`, "utf8");
    }
  } catch {
    // Serverless disks are read-only outside /tmp. The seed names still load.
  }
}

/** Read display-name map: { [streamId]: { name, worker } } */
export function readPeople() {
  ensure();
  try {
    const saved = JSON.parse(fs.readFileSync(file, "utf8"));
    return { ...seed, ...saved };
  } catch {
    return { ...seed };
  }
}

/** Save a person's display name for a stream id. */
export function savePerson(streamId, { name, worker }) {
  ensure();
  const data = readPeople();
  data[String(streamId)] = {
    name: String(name || "").trim() || `Person #${streamId}`,
    worker: worker || null,
    updatedAt: new Date().toISOString(),
  };
  try {
    fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  } catch {
    // Name still returns for this response when the disk cannot be written.
  }
  return data[String(streamId)];
}
