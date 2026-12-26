import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const entry of [
  "ai/main.py",
  "backend/express/.env",
  "backend/express/generated/client/index.js",
]) {
  if (!existsSync(path.join(root, entry))) {
    console.error(`Missing ${entry}. Follow README.md and run npm run setup.`);
    process.exit(1);
  }
}
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const children = ["backend/express", "frontend"].map((folder) =>
  spawn(npm, ["run", "dev"], {
    cwd: path.join(root, folder),
    stdio: "inherit",
    env: process.env,
  }),
);
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill("SIGTERM");
  setTimeout(() => process.exit(code), 1000).unref();
}
for (const child of children) {
  child.on("error", () => stop(1));
  child.on("exit", (code) => {
    if (!stopping) stop(code || 1);
  });
}
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
