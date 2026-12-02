# EcoFluxo · painel web (Next.js). Repassa /api/* para o backend.
# Build multi-stage (#188): separa dependências, compilação Next.js e imagem final standalone,
# sem devDependencies, sem código-fonte TypeScript e sem arquivos .env na imagem final.

# Etapa 1: instala dependências completas necessárias para a compilação
FROM node:22-alpine AS deps
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# Etapa 2: compila a aplicação em modo standalone com o endereço interno do backend
FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_OUTPUT=standalone
# O Next grava o repasse de /api/* no build (.next/routes-manifest.json), por isso o endereço
# do backend entra aqui, e não só na execução. No docker-compose, o backend é "backend:3000".
ARG BACKEND_URL=http://backend:3000
ENV BACKEND_URL=$BACKEND_URL

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN mkdir -p /app/public && npm run build

# Etapa 3: imagem final enxuta executada com usuário sem privilégios
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3001
ENV HOSTNAME=0.0.0.0

COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

# Usuário sem privilégios (já existe na imagem oficial do Node).
USER node
EXPOSE 3001
CMD ["node", "server.js"]
