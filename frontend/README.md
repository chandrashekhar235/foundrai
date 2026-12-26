# FoundrAI frontend

See [the project README](../README.md) for setup, authentication, model scope, verification, and deployment instructions.

Run `npm run dev` in this directory for the frontend alone. The API must be running separately. Set `BACKEND_URL` in `.env.local`; browser requests use the same-origin `/api` proxy. Build with `npm run build`, then use `npm start` or the standalone Docker image.
