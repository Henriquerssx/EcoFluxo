# EcoFluxo · backend da plataforma (ingestão MQTT, API e Luna).
# Build multi-stage (#188): separa a instalação de dependências da imagem final de execução.
# As variáveis vêm do docker-compose (env_file: src/backend/.env) ou do provedor em nuvem;
# o arquivo .env nunca entra na imagem (.dockerignore).

# Etapa 1: instala apenas dependências de produção de forma determinística
FROM node:22-alpine AS deps
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Etapa 2: imagem final enxuta executada com usuário sem privilégios (código somente leitura)
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Usuário sem privilégios (já existe na imagem oficial do Node); /app permanece somente leitura para node.
USER node
EXPOSE 3000
CMD ["node", "server.js"]
