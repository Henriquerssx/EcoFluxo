# EcoFluxo · painel web (Next.js). Repassa /api/* para o backend.
FROM node:22-alpine

WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# O Next grava o repasse de /api/* no build (.next/routes-manifest.json), por isso o endereço
# do backend entra aqui, e não só na execução. No docker-compose, o backend é "backend:3000".
ARG BACKEND_URL=http://backend:3000
ENV BACKEND_URL=$BACKEND_URL

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build && chown -R node:node /app

ENV NODE_ENV=production
# Usuário sem privilégios (já existe na imagem oficial do Node).
USER node
EXPOSE 3001
CMD ["npm", "start"]
