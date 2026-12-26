# Sitio estático servido por Nginx 1.26 (R-04). El contexto es la raíz del repositorio.
FROM node:22-alpine AS compilacion
ENV NEXT_TELEMETRY_DISABLED=1
# Dirección de la API que queda escrita en el sitio; vacía = el mismo origen.
ARG NEXT_PUBLIC_URL_API=
ENV NEXT_PUBLIC_URL_API=$NEXT_PUBLIC_URL_API
# Con «si», incluye el banco de pruebas de la interfaz; nunca en producción (specs/005).
ARG BANCO_UI=
ENV BANCO_UI=$BANCO_UI
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --workspace frontend --no-audit --no-fund
COPY frontend/ frontend/
RUN npm run compilar --workspace frontend

FROM nginx:1.26-alpine
# Como plantilla: el puerto de la API se toma del entorno al arrancar.
ENV PUERTO_API=3000
COPY frontend/nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=compilacion /app/frontend/out /usr/share/nginx/html
