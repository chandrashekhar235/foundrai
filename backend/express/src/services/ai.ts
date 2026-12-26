import { spawn } from "node:child_process";
import path from "node:path";
import { config } from "../config/env";
export class AnalysisError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
let active = 0;
export function runAI(
  startup: Record<string, unknown>,
  health = false,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> {
  if (active >= config.aiConcurrency)
    return Promise.reject(
      new AnalysisError(429, "Analysis is busy. Please try again shortly."),
    );
  active++;
  return new Promise((resolve, reject) => {
    const child = spawn(
      config.python,
      [path.join(config.aiRoot, "main.py"), ...(health ? ["--health"] : [])],
      {
        cwd: config.projectRoot,
        env: {
          ...process.env,
          PYTHONUNBUFFERED: "1",
          PYTHONDONTWRITEBYTECODE: "1",
        OMP_NUM_THREADS: "1",
        OPENBLAS_NUM_THREADS: "1",
        MKL_NUM_THREADS: "1",
        NUMEXPR_NUM_THREADS: "1",
        },
        stdio: ["pipe", "pipe", "pipe"],
      },
    );
    let output = "";
    let length = 0;
    let settled = false;
    const finish = (error?: AnalysisError, value?: Record<string, unknown>) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      if (error) {
        child.kill("SIGKILL");
        reject(error);
      } else resolve(value!);
    };
    const abort = () => finish(new AnalysisError(499, "Analysis cancelled."));
    const timer = setTimeout(
      () =>
        finish(new AnalysisError(504, "Analysis timed out. Please try again.")),
      config.aiTimeout,
    );
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) abort();
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      length += Buffer.byteLength(chunk);
      if (length > 8 * 1024 * 1024)
        return finish(
          new AnalysisError(
            502,
            "Analysis response exceeded the allowed size.",
          ),
        );
      output += chunk.toString();
    });
    // Drain stderr without logging founder inputs, model output, or internal paths.
    child.stderr.resume();
    child.stdin.on("error", () =>
      finish(
        new AnalysisError(
          503,
          "The analysis engine is temporarily unavailable.",
        ),
      ),
    );
    child.on("error", () =>
      finish(
        new AnalysisError(
          503,
          "The analysis engine could not start. Please contact the administrator.",
        ),
      ),
    );
    child.on("close", (code) => {
      active--;
      if (settled) return;
      if (code !== 0)
        return finish(
          new AnalysisError(
            503,
            "The analysis engine is temporarily unavailable.",
          ),
        );
      try {
        const result: unknown = JSON.parse(output);
        if (
          !result ||
          typeof result !== "object" ||
          Array.isArray(result) ||
          (result as Record<string, unknown>).success === false
        )
          throw new Error("Invalid result");
        finish(undefined, result as Record<string, unknown>);
      } catch {
        finish(
          new AnalysisError(
            502,
            "The analysis engine returned an invalid response.",
          ),
        );
      }
    });
    child.stdin.end(health ? "" : JSON.stringify(startup));
  });
}
