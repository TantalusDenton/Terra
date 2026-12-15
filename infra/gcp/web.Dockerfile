FROM node:22-bookworm-slim AS build
WORKDIR /app/web
COPY web/package*.json ./
RUN npm ci --include=dev --include=optional --no-audit --no-fund
COPY web ./
COPY infra/gcp/prepare-web.mjs /app/infra/gcp/prepare-web.mjs
ARG TERRA_PUBLIC_MANIFEST_B64
RUN node /app/infra/gcp/prepare-web.mjs && npm run build:node
USER node
ENV NODE_ENV=production TERRA_CLOUD_RUN=1 PORT=8080
EXPOSE 8080
CMD ["npm", "run", "start:node"]
