# Etapa 1: Construir la aplicación frontend
FROM node:24-alpine AS frontend-build

# Habilitar pnpm usando corepack (incluido en Node)
RUN corepack enable

# Establecer el directorio de trabajo
WORKDIR /app

# Copiar package.json y package-lock.json
COPY package*.json ./

# Instalar dependencias
RUN pnpm install

# Copiar el resto del código
COPY . .

# Compilar la aplicación
RUN pnpm run build

# Etapa 2: Servir la aplicación con Nginx
FROM nginx:alpine

# Copiar configuración personalizada de Nginx (proxy /api y SPA fallback)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copiar la carpeta dist de la etapa 1 a /usr/share/nginx/html
COPY --from=frontend-build /app/dist /usr/share/nginx/html

# Exponer el puerto 80
EXPOSE 80

# Iniciar Nginx
CMD ["nginx", "-g", "daemon off;"]