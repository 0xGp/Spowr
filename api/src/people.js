import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(dir, "../data/people.json");

function ensure() {
  const folder = path.dirname(file);
  if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, "{}\n", "utf8");
}

/** Read display-name map: { [streamId]: { name, worker } } */
export function readPeople() {
  ensure();
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return {};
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
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  return data[String(streamId)];
}
