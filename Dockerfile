FROM node:20.10-slim AS base
ARG APP_ENV
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

FROM base AS deps
WORKDIR /app
# Install dependencies based on the preferred package manager
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN \
  if [ -f pnpm-lock.yaml ]; then pnpm i --frozen-lockfile; \
  else echo "Lockfile not found." && exit 1; \
  fi

FROM base AS builder
RUN corepack enable
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG APP_ENV=production
# Set the environment for Vite build
ENV VITE_ENVIRONMENT=$APP_ENV
# Build the application
RUN pnpm run build

FROM base AS runner
RUN corepack enable
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY package.json ./
COPY vite.config.ts ./
COPY verify-config.sh ./
COPY extract-real-config.sh ./
# Copy source config files for verification purposes
COPY --from=builder /app/src/config ./src/config
RUN chmod +x verify-config.sh extract-real-config.sh

EXPOSE 3000
ENV PORT 3000
ENV HOSTNAME "0.0.0.0"
CMD ["pnpm", "start"]
