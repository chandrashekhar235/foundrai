import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import net from "node:net";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const backend = path.join(root, "backend/express");
const require = createRequire(path.join(backend, "package.json"));
require("dotenv").config({ path: path.join(backend, ".env"), quiet: true });
const { PrismaClient } = require(path.join(backend, "generated/client"));
const database = new URL(
  process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || "",
);
if (!["localhost", "127.0.0.1", "[::1]"].includes(database.hostname))
  throw new Error(
    "Integration tests require a local PostgreSQL database; production databases are never used.",
  );
const schema = `foundrai_test_${randomBytes(8).toString("hex")}`;
database.searchParams.set("schema", schema);
const databaseUrl = database.toString();
const client = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
const env = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  JWT_SECRET: randomBytes(48).toString("hex"),
  NODE_ENV: "test",
  FRONTEND_URL: "http://localhost:3000",
  MAIL_MODE: "file",
  AI_CONCURRENCY: "1",
};
let server;
let output = "";
let schemaCreated = false;
try {
  await client.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
  schemaCreated = true;
  const push = spawnSync(
    process.execPath,
    [
      path.join(backend, "node_modules/prisma/build/index.js"),
      "db",
      "push",
      "--skip-generate",
      "--schema",
      path.join(backend, "prisma/schema.prisma"),
    ],
    { cwd: backend, env, encoding: "utf8", timeout: 60000 },
  );
  if (push.status !== 0)
    throw new Error(
      "Could not initialize the isolated test schema. " +
        (push.stderr || "").replaceAll(databaseUrl, "[DATABASE_URL]"),
    );
  const port = await new Promise((resolve) => {
    const socket = net.createServer();
    socket.listen(0, "127.0.0.1", () => {
      const port = socket.address().port;
      socket.close(() => resolve(port));
    });
  });
  const base = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, [path.join(backend, "dist/server.js")], {
    cwd: backend,
    env: { ...env, PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.on("data", (chunk) => {
    output += chunk;
  });
  server.stderr.on("data", (chunk) => {
    output += chunk;
  });
  let ready = false;
  for (let i = 0; i < 120; i++) {
    try {
      const response = await fetch(base + "/health/ready");
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {
      /* Await startup. */
    }
    if (server.exitCode !== null) break;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  assert.ok(ready, "API must report database and AI readiness");
  const request = async (
    endpoint,
    { method = "GET", cookie, body, origin } = {},
  ) => {
    const response = await fetch(base + endpoint, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
        ...(origin ? { Origin: origin } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const data = await response.json();
    return {
      status: response.status,
      data,
      headers: response.headers,
      cookie: response.headers
        .getSetCookie()
        .map((value) => value.split(";")[0])
        .join("; "),
    };
  };
  const suffix = randomBytes(6).toString("hex");
  const email = `audit-${suffix}@example.invalid`;
  const password = `Initial-${randomBytes(12).toString("hex")}`;
  assert.equal((await request("/api/auth/me")).status, 401);
  assert.equal(
    (
      await request("/api/auth/signup", {
        method: "POST",
        body: { name: [], email, password },
      })
    ).status,
    400,
  );
  const signup = await request("/api/auth/signup", {
    method: "POST",
    body: {
      name: "Integration Founder",
      email: ` ${email.toUpperCase()} `,
      password,
    },
  });
  assert.equal(signup.status, 201);
  assert.equal(signup.data.user.email, email);
  assert.equal(signup.data.user.password, undefined);
  assert.equal(signup.data.token, undefined);
  assert.match(signup.headers.get("set-cookie"), /HttpOnly/i);
  assert.match(signup.headers.get("set-cookie"), /SameSite=Lax/i);
  const cookie = signup.cookie;
  assert.equal((await request("/api/auth/me", { cookie })).status, 200);
  assert.equal(
    (await request("/api/auth/me", { cookie: "foundrai_session=invalid" }))
      .status,
    401,
  );
  assert.equal(
    (
      await request("/api/auth/signup", {
        method: "POST",
        body: { name: "Other", email, password },
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await request("/api/auth/login", {
        method: "POST",
        body: { email, password: "wrong-password" },
      })
    ).status,
    401,
  );
  const login = await request("/api/auth/login", {
    method: "POST",
    body: { email: email.toUpperCase(), password, rememberMe: true },
  });
  assert.equal(login.status, 200);
  assert.match(login.headers.get("set-cookie"), /Max-Age=2592000/);
  const payload = {
    startupName: "CodePilot",
    idea: "An online learning platform for college students to practice coding interviews",
    industry: "education",
    targetCustomer: "College students",
    location: "India",
    problem: "Students need practical interview preparation",
    solution: "Personalized coding exercises and interview feedback",
    businessModel: "Subscription",
  };
  assert.equal(
    (await request("/api/analyze", { method: "POST", body: payload })).status,
    401,
  );
  assert.equal(
    (await request("/api/analyze", { method: "POST", cookie, body: {} }))
      .status,
    400,
  );
  const analysis = await request("/api/analyze", {
    method: "POST",
    cookie,
    body: payload,
  });
  assert.equal(analysis.status, 200);
  assert.ok(analysis.data.id);
  assert.ok(analysis.data.data.competitor_analysis.length > 0);
  assert.equal(
    analysis.data.data.startup_success_analysis.acquisition_probability,
    null,
  );
  assert.equal(
    (await request("/api/analyses", { cookie })).data.analyses.length,
    1,
  );
  assert.equal(
    (await request(`/api/analyses/${analysis.data.id}`, { cookie })).data
      .analysis.result.startup.startupName,
    payload.startupName,
  );
  const second = await request("/api/auth/signup", {
    method: "POST",
    body: {
      name: "Second Founder",
      email: `second-${suffix}@example.invalid`,
      password,
    },
  });
  assert.equal(second.status, 201);
  assert.equal(
    (
      await request(`/api/analyses/${analysis.data.id}`, {
        cookie: second.cookie,
      })
    ).status,
    404,
  );
  assert.equal(
    (await request("/api/analyses", { cookie: second.cookie })).data.analyses
      .length,
    0,
  );
  assert.equal(
    (
      await request("/api/auth/logout", {
        method: "POST",
        cookie,
        origin: "https://untrusted.example",
      })
    ).status,
    403,
  );
  const simultaneous = await Promise.all([
    request("/api/analyze", { method: "POST", cookie, body: payload }),
    request("/api/analyze", { method: "POST", cookie, body: payload }),
  ]);
  assert.deepEqual(simultaneous.map((item) => item.status).sort(), [200, 429]);
  const unknown = await request("/api/auth/forgot-password", {
    method: "POST",
    body: { email: `unknown-${suffix}@example.invalid` },
  });
  const reset = await request("/api/auth/forgot-password", {
    method: "POST",
    body: { email },
  });
  assert.equal(reset.status, 200);
  assert.deepEqual(reset.data, unknown.data);
  const mailFolder = path.join(backend, ".local/mail");
  let resetToken;
  for (const name of await readdir(mailFolder)) {
    if (!name.endsWith(".json")) continue;
    const mail = JSON.parse(
      await readFile(path.join(mailFolder, name), "utf8"),
    );
    if (mail.to === email)
      resetToken = new URL(mail.resetUrl).searchParams.get("token");
  }
  assert.ok(resetToken);
  const newPassword = `Updated-${randomBytes(12).toString("hex")}`;
  assert.equal(
    (
      await request("/api/auth/reset-password", {
        method: "POST",
        body: { token: resetToken, password: newPassword },
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await request("/api/auth/reset-password", {
        method: "POST",
        body: { token: resetToken, password: newPassword },
      })
    ).status,
    400,
  );
  assert.equal((await request("/api/auth/me", { cookie })).status, 401);
  assert.equal(
    (
      await request("/api/auth/login", {
        method: "POST",
        body: { email, password },
      })
    ).status,
    401,
  );
  const updated = await request("/api/auth/login", {
    method: "POST",
    body: { email, password: newPassword },
  });
  assert.equal(updated.status, 200);
  const logout = await request("/api/auth/logout", {
    method: "POST",
    cookie: updated.cookie,
  });
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get("set-cookie"), /Expires=Thu, 01 Jan 1970/i);
  assert.equal(output.includes(password), false);
  assert.equal(output.includes(newPassword), false);
  console.log(
    "Integration checks passed: normalized signup/login, HttpOnly sessions, protected API, saved reports, cross-account isolation, concurrency limit, recovery, single-use reset, session revocation, and logout.",
  );
} finally {
  if (server && server.exitCode === null) {
    server.kill("SIGTERM");
    await Promise.race([
      new Promise((resolve) => server.once("exit", resolve)),
      new Promise((resolve) =>
        setTimeout(() => {
          server.kill("SIGKILL");
          resolve();
        }, 5000),
      ),
    ]);
  }
  if (schemaCreated)
    await client.$executeRawUnsafe(`DROP SCHEMA "${schema}" CASCADE`);
  await client.$disconnect();
}
