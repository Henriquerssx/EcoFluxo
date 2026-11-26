# EcoFluxo · backend da plataforma (ingestão MQTT, API e Luna).
# As variáveis vêm do docker-compose (env_file: src/backend/.env); o .env nunca entra na imagem.
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .

# Usuário sem privilégios (já existe na imagem oficial do Node).
USER node
EXPOSE 3000
CMD ["node", "server.js"]
