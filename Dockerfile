# ── Stage 1: build landing page (Vite) ────────────────────────
FROM node:22-alpine AS build
WORKDIR /app

# Variabel VITE_* ditanam ke JavaScript saat build (bukan saat container jalan),
# jadi harus dikirim sebagai build args. Ganti nilainya → build ulang image.
ARG VITE_API_URL=https://berstudio.id
ARG VITE_META_PIXEL_ID=""
ENV VITE_API_URL=$VITE_API_URL \
    VITE_META_PIXEL_ID=$VITE_META_PIXEL_ID

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# ── Stage 2: sajikan file statis dengan nginx (non-root) ──────
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null || exit 1
