# Web image: the React build served by nginx, which also proxies the API.
# Build context is the repo root (see deploy/compose.yml).

FROM docker.io/library/node:22-bookworm-slim AS build
WORKDIR /src
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
# The shop's public settings (REACT_APP_*). They end up in the browser
# bundle, so never put secrets in that file.
COPY deploy/frontend.env ./.env.production.local
# No inline <script> in index.html, so a strict Content-Security-Policy can be
# turned on later
ENV INLINE_RUNTIME_CHUNK=false GENERATE_SOURCEMAP=false
RUN npm run build

FROM docker.io/nginxinc/nginx-unprivileged:stable-alpine
COPY deploy/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY deploy/nginx/security-headers.conf /etc/nginx/security-headers.conf
COPY deploy/nginx/proxy.inc /etc/nginx/proxy.inc
COPY --from=build /src/build /usr/share/nginx/html
