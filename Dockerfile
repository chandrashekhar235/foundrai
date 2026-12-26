FROM node:24-trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv ca-certificates openssl libgomp1 && rm -rf /var/lib/apt/lists/*
WORKDIR /app/backend/express
COPY backend/express/package.json backend/express/package-lock.json ./
RUN npm ci
COPY backend/express/ ./
RUN npm run build
WORKDIR /app
RUN python3 -m venv /opt/venv
COPY ai/requirements.txt ./ai/requirements.txt
RUN /opt/venv/bin/pip install --no-cache-dir -r ai/requirements.txt
COPY ai/ ./ai/
ENV NODE_ENV=production
ENV PYTHON_PATH=/opt/venv/bin/python
ENV PORT=10000
EXPOSE 10000
WORKDIR /app/backend/express
USER node
CMD ["npm", "run", "start:production"]
