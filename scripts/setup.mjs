import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const python =
  process.env.PYTHON_PATH ||
  (process.platform === "win32" ? "python" : "python3.13");
function run(command, args, folder = root) {
  const result = spawnSync(command, args, {
    cwd: folder,
    stdio: "inherit",
    env: process.env,
  });
  if (result.error || result.status !== 0) {
    console.error("Setup failed. See the command output above.");
    process.exit(result.status || 1);
  }
}
for (const folder of ["backend/express", "frontend"])
  run(npm, ["ci"], path.join(root, folder));
if (!existsSync(path.join(root, ".venv"))) run(python, ["-m", "venv", ".venv"]);
const venvPython = path.join(
  root,
  ".venv",
  process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
);
run(venvPython, ["-m", "pip", "install", "-r", "ai/requirements.txt"]);
run(npm, ["exec", "prisma", "generate"], path.join(root, "backend/express"));
console.log(
  "Dependencies ready. Configure your environment, run npm run migrate, then npm run dev.",
);
