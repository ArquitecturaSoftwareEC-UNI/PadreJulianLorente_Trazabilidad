# Un solo código, dos artefactos: destinos «api» y «worker». El contexto es la raíz del repositorio.
FROM node:22-alpine AS base
# Prisma necesita openssl para elegir y ejecutar su motor de consultas.
RUN apk add --no-cache openssl
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/

FROM base AS compilacion
RUN npm ci --workspace backend --no-audit --no-fund
COPY backend/ backend/
RUN npm run compilar --workspace backend

FROM base AS dependencias
# Sin «optional»: npm conservaría la CLI de Prisma y TypeScript, pares opcionales del cliente.
RUN npm ci --workspace backend --omit=dev --omit=optional --no-audit --no-fund && mkdir -p backend/node_modules

FROM node:22-alpine AS ejecucion
RUN apk add --no-cache openssl
ENV NODE_ENV=production
WORKDIR /app/backend
COPY --from=dependencias /app/node_modules /app/node_modules
# El cliente generado al compilar (sustituye al vacío que deja la instalación sin desarrollo).
COPY --from=compilacion /app/node_modules/.prisma /app/node_modules/.prisma
COPY --from=dependencias /app/backend/node_modules ./node_modules
COPY --from=compilacion /app/backend/dist ./dist
USER node

# Arranque directo con node para que reciba las señales de parada.
FROM ejecucion AS api
CMD ["node", "dist/main-api.js"]

FROM ejecucion AS worker
CMD ["node", "dist/main-worker.js"]
