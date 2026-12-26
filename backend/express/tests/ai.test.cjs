const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
process.env.DATABASE_URL = "postgresql://unused:unused@localhost:5432/unused";
process.env.JWT_SECRET = "test-only-secret-not-used-outside-unit-tests";
process.env.AI_ROOT = path.join(__dirname, "fixtures");
process.env.PYTHON_PATH = process.env.TEST_PYTHON || "python3";
process.env.AI_TIMEOUT_MS = "300";
process.env.AI_CONCURRENCY = "1";
const { runAI } = require("../dist/services/ai");
test("AI subprocess timeout frees capacity and invalid JSON is rejected", async () => {
  await assert.rejects(
    runAI({ mode: "timeout" }),
    (error) => error.status === 504,
  );
  await new Promise((resolve) => setTimeout(resolve, 100));
  await assert.rejects(
    runAI({ mode: "invalid" }),
    (error) => error.status === 502,
  );
  const result = await runAI({});
  assert.equal(result.success, true);
});
test("AI subprocess supports cancellation", async () => {
  const abort = new AbortController();
  const work = runAI({ mode: "timeout" }, false, abort.signal);
  abort.abort();
  await assert.rejects(work, (error) => error.status === 499);
});
