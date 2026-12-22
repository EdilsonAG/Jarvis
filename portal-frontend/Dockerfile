# etapa 1: gera os arquivos estáticos do React
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# etapa 2: serve os arquivos com o nginx (imagem pequena, sem Node)
FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
# React com navegação no front: qualquer caminho devolve o index.html
RUN printf 'server {\n  listen 80;\n  root /usr/share/nginx/html;\n  location / { try_files $uri /index.html; }\n}\n' > /etc/nginx/conf.d/default.conf