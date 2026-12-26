import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const venv = path.join(
  root,
  ".venv",
  process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
);
const python = process.env.PYTHON_PATH || (existsSync(venv) ? venv : "python3");
const result = spawnSync(
  python,
  ["-B", "-m", "unittest", "discover", "-s", "ai/tests", "-v"],
  {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
  },
);
process.exit(result.status ?? 1);
