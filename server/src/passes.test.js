import test from "node:test";
import assert from "node:assert/strict";
import { createDesk } from "./passes.js";
import { complete } from "./models.js";

test("issue returns a secret that resolves until expiry", () => {
  const desk = createDesk();
  const issued = desk.issue("0xabc", 1_700_000_000, 1_699_000_000);
  assert.match(issued.token, /^aesum_/);
  assert.equal(desk.lookup(issued.token, 1_699_000_100).subscriber, "0xabc");
  assert.throws(() => desk.lookup("aesum_nope", 1_699_000_100), { code: "unknown_key" });
  assert.throws(() => desk.lookup(issued.token, 1_700_000_000), { code: "pass_expired" });
});

test("guide and echo answer through the same key's models", () => {
  assert.equal(
    complete("guide", [{ role: "user", content: "How do I get a key?" }]),
    "The API key is shown once after the pass is paid. Send it as Authorization: Bearer."
  );
  assert.equal(
    complete("guide", [{ role: "user", content: "Which models are on this pass?" }]),
    "This pass includes two models: guide and echo."
  );
  assert.equal(
    complete("echo", [{ role: "user", content: "ping" }]),
    "ping"
  );
  assert.throws(() => complete("gpt", [{ role: "user", content: "hi" }]), { code: "unknown_model" });
});
