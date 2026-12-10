const GUIDE_KEY =
  "The API key is shown once after the pass is paid. Send it as Authorization: Bearer.";
const GUIDE_MODELS = "This pass includes two models: guide and echo.";
const GUIDE_DEFAULT =
  "Pay 1 tUSD8 for a 7-day pass. The key it issues can call guide and echo.";

/// Complete one prompt for a model on the pass.
/// `guide` explains the pass. `echo` returns the latest user text.
/// Throws `unknown_model` or `empty`.
export function complete(model, messages) {
  const last = [...(messages || [])].reverse().find((m) => m && m.role === "user");
  const content = typeof last?.content === "string" ? last.content.trim() : "";
  if (!content) {
    const err = new Error("empty");
    err.code = "empty";
    throw err;
  }
  if (model === "echo") return content;
  if (model === "guide") {
    if (/model/i.test(content)) return GUIDE_MODELS;
    if (/key/i.test(content)) return GUIDE_KEY;
    return GUIDE_DEFAULT;
  }
  const err = new Error("unknown_model");
  err.code = "unknown_model";
  throw err;
}
