# Build stage
FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Production stage with Nginx
FROM nginx:alpine

ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1 \
    NGINX_ENVSUBST_FILTER="^(PORT|BACKEND_HOST|BACKEND_PORT|NGINX_LOCAL_RESOLVERS|TRUST_RAILWAY_EDGE)$"

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --chmod=755 nginx-runtime.envsh /docker-entrypoint.d/19-smartfinance.envsh

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
