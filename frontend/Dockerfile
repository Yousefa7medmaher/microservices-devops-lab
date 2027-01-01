# Stage 1: build the static files
FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: nginx serves them. No Node.js in the final image.
# This variant already runs as a non-root user (uid 101).
FROM nginxinc/nginx-unprivileged:stable-alpine
# Security fixes that came out after this base image was built
USER 0
RUN apk upgrade --no-cache
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
USER 101
EXPOSE 8080
