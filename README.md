# FoundrAI

FoundrAI combines a Next.js frontend, an authenticated Express API, PostgreSQL, and a local Python analysis pipeline. Reports focus on three validation questions, four input-specific experiments, and up to four topic-matched reference records in an expandable source section. Completed reports are private to the signed-in account and can be reopened, exported as JSON, or printed to PDF.

## Local development

Use Node 24, Python 3.13 compatible with `ai/requirements.txt`, and PostgreSQL 16 or later. Docker Compose is an alternative below.

1. Copy `backend/express/.env.example` to `backend/express/.env`. Configure `DATABASE_URL` for an existing local database and generate a random `JWT_SECRET` with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`.
2. Copy `frontend/.env.example` to `frontend/.env.local`. `BACKEND_URL=http://127.0.0.1:5001` is the default. Keep all database, JWT, and email credentials exclusively on the backend.
3. Run `npm run setup`. It installs the two Node dependency trees, creates a Python virtual environment if needed, installs pinned Python requirements, and generates the Prisma client. Existing environment files are preserved.
4. Run `npm run migrate` to apply the additive migrations to the configured database. Existing accounts are preserved.
5. Run `npm run dev`, then open http://localhost:3000. The API runs on port 5001. Both processes stop when the launcher is interrupted.

For Google sign-in, set matching `GOOGLE_CLIENT_ID` on the backend and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` on the frontend. Add the exact frontend origins to the Google OAuth client, including `http://localhost:3000` and the production HTTPS domain. Restart/rebuild the frontend after changing public variables. Google sign-in is hidden when the frontend client ID is absent; email/password sign-in continues to work.

## Authentication and recovery

The API signs and verifies HttpOnly session cookies. Tokens are not stored in localStorage or returned to browser JavaScript. Login sessions are checked against the current database user. Password reset changes invalidate previous sessions. Remember Me uses a 30-day cookie; otherwise the cookie is session-only with a one-day token lifetime. Same-origin API requests are proxied by Next.js, so third-party-cookie restrictions do not break authentication.

Development password-reset messages are written to `backend/express/.local/mail/` when `MAIL_MODE=file`. This folder contains private, temporary reset links; it is ignored by Git and Docker. Open the latest message for the requested account locally. No external email is sent in file mode.

Production recovery uses the [Resend email API](https://resend.com/docs/api-reference/emails/send-email). Set `RESEND_API_KEY` and `EMAIL_FROM` to a verified sending address. File delivery is never enabled in production. Reset links last 30 minutes, are stored only as hashes in PostgreSQL, and can be used once. The public response does not disclose whether an email is registered. Without a configured sender the form reports that reset email is unavailable; it does not claim to have sent email.

## Verification

- `npm run typecheck`: both TypeScript projects.
- `npm run lint`: frontend ESLint.
- `npm run test:model`: relevance regression tests, industry aliases, customer segments, sparse inputs, deduplication and report contracts.
- `npm run build`: backend client generation/compile and frontend production build.
- `npm --prefix backend/express test`: subprocess timeout and cancellation checks after a backend build.
- `npm run test:integration`: real API, database, and Python tests. Requires local PostgreSQL, generated Prisma, and a built backend. It creates a randomly named disposable schema, never reads existing accounts, and drops only that schema on completion. Remote databases are rejected. Password recovery uses the local file outbox; no external messages are sent.

## Model scope and training

The active analyzer uses topic-filtered TF-IDF retrieval over bundled reference records. Startup name, location and form labels are excluded from matching; problem and solution receive extra weight. A match must share task vocabulary, not merely an industry. Known sector mismatches and duplicate records are rejected, results are capped at four, and generated expanded datasets are excluded. When there is no close match, the report says so rather than filling the response with unrelated records.

The customer-segment label is a transparent heuristic based on the stated audience, with mixed and unclear cases preserved. It does not establish who pays. The old 30-row Logistic Regression classifier and training script remain in the repository for research but do not determine the current report or a business-success score.

The default brief shows three questions to resolve and four experiments tailored to the submitted customer, problem, solution, location and revenue model. Sources, match reasons and submitted details can be expanded. Company profiles are archived and unverified; alternative categories are not named competitors. There is no live web research or verified market sizing. Generic personas, template dumps, automatic financial projections and acquisition probabilities are not produced. Existing saved reports remain readable and can be regenerated with the new analyzer.

Report schema version 2 preserves legacy top-level fields for persisted JSON compatibility. Unsupported financial and acquisition assessments are explicitly unassessed, not zero. The `/demo` fixture is generated by running the current analyzer on the fictional CodePilot input. Source records carry file paths and stable record identifiers for review.

## Deployment

Deploy `frontend/` on Vercel using the Next.js preset and Node 24. Set `BACKEND_URL` to the healthy Express API origin (for example `https://your-service.onrender.com`), without requiring a trailing `/api`. `NEXT_PUBLIC_API_URL` is supported only as a legacy server-side fallback. The browser always calls its own `/api/...` routes. Set the optional public Google client ID before building.

Deploy the API from the repository root using `Dockerfile`. Set `DATABASE_URL` to a persistent PostgreSQL instance, `JWT_SECRET` to a long random secret, `FRONTEND_URL` to the exact HTTPS website origin, and `GOOGLE_CLIENT_ID` if enabled. Set `AI_CONCURRENCY=1` on a small instance; increase only with measured memory capacity. The image installs Python in `/opt/venv`, generates Prisma, builds TypeScript, and applies migrations before starting. Use `/health/ready` as the Render health-check path; `/health` is liveness only. The readiness check verifies database connectivity and successful model initialization.

A healthy frontend does not establish backend availability. If Render returns `hibernate-rate-limited`, inspect service state, recent deploys/events, instance limits, and billing/usage in the Render dashboard. Do not repeatedly redeploy the frontend to address an unavailable API. No plan upgrade or paid resource creation is performed automatically.

The frontend Dockerfile also creates a production build and serves the standalone output as a non-root user. Its build context excludes host `node_modules`, `.next`, and environment files. Pass `NEXT_PUBLIC_GOOGLE_CLIENT_ID` as a build argument if using Google sign-in.

## Local Docker Compose

Copy `.env.compose.example` to a root `.env` and replace both password placeholders with independent random values. Run `docker compose up --build`. Compose supplies PostgreSQL, waits for database/API readiness, applies migrations, and exposes the frontend on localhost:3000 and the API on localhost:5001. Database storage persists in a named volume. This configuration is for local development; backend cookies are not marked Secure over localhost HTTP. Use HTTPS and `NODE_ENV=production` for an internet deployment.

## Current product offering

The preview is free with fair-use limits. Pricing links lead to account creation. Paid subscriptions, team workspaces, GitHub OAuth, and automated pitch decks are not advertised as available features. No payment details are collected. The example report at `/demo` is generated from a fictional sample and requires no account.

## Operational notes

Analysis requests are authenticated, size-validated, rate-limited, and bounded by a concurrency limit, response-size limit, and timeout. Client disconnections cancel the Python process. Diagnostic internals, passwords, profiles, and model outputs are not written to normal API logs. The in-memory limiter is per API instance; a multi-instance deployment should use a shared rate-limit store. Session cookies require the frontend/API proxy to forward Set-Cookie correctly.

Keep `.env*`, virtual environments, generated Prisma clients, local recovery mail, and Node dependencies out of version control. Existing ignored files remain on disk when removed from Git tracking. If old authentication logs contained real credentials, remove access to those logs and rotate the affected credentials separately.
