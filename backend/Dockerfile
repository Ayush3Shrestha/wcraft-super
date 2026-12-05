# API server image. Built by deploy/compose.yml; see deploy/README.md.
FROM docker.io/library/node:22-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force

# Code stays owned by root, so the app can't change itself. Only uploads/ is
# writable. Its images (the ones committed to the repo) seed the uploads
# volume the first time it is created.
COPY . .
RUN mkdir -p uploads && chown -R node:node uploads

USER node
EXPOSE 8081
CMD ["node", "app.js"]
