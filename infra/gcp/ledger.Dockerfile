FROM node:22-bookworm-slim
WORKDIR /app/services
COPY services/package*.json ./
RUN npm ci --include=dev --include=optional --no-audit --no-fund
COPY services/src ./src
COPY services/tsconfig.json ./
COPY web/config/default-deployment.json /app/web/config/default-deployment.json
COPY operator/network-spec.json /app/operator/network-spec.json
COPY infra/gcp/prepare-web.mjs /app/infra/gcp/prepare-web.mjs
ARG TERRA_PUBLIC_MANIFEST_B64
RUN mkdir -p /app/web/lib && node /app/infra/gcp/prepare-web.mjs \
    && (test -f /app/web/lib/deployment.json || cp /app/web/config/default-deployment.json /app/web/lib/deployment.json)
RUN mkdir -p /app/runtime && chown node:node /app/runtime
USER node
ENV TERRA_RUNTIME=/app/runtime TERRA_LEDGER_PORT=5190
CMD ["npm", "start"]
