import { cpSync, existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const standalone = path.join(root, ".next/standalone");
if (!existsSync(path.join(standalone, "server.js"))) {
  console.error("Production build missing. Run npm run build first.");
  process.exit(1);
}
for (const folder of ["public", ".next/static"])
  cpSync(path.join(root, folder), path.join(standalone, folder), {
    recursive: true,
  });
process.env.HOSTNAME ||= "0.0.0.0";
await import(pathToFileURL(path.join(standalone, "server.js")).href);
