# Sitio estático servido por Nginx 1.26 (R-04). El contexto es la raíz del repositorio.
FROM node:22-alpine AS compilacion
ENV NEXT_TELEMETRY_DISABLED=1
# Dirección de la API que queda escrita en el sitio; vacía = el mismo origen.
ARG NEXT_PUBLIC_URL_API=
ENV NEXT_PUBLIC_URL_API=$NEXT_PUBLIC_URL_API
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --workspace frontend --no-audit --no-fund
COPY frontend/ frontend/
RUN npm run compilar --workspace frontend

FROM nginx:1.26-alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=compilacion /app/frontend/out /usr/share/nginx/html
