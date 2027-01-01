# Stage 1: build the static files
FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: nginx serves them. No Node.js in the final image.
# Alpine's own nginx package gets security fixes sooner than the ready-made nginx images.
FROM alpine:3.24
RUN apk upgrade --no-cache && apk add --no-cache nginx
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist /usr/share/nginx/html
USER 101
EXPOSE 8080
CMD ["nginx", "-e", "stderr", "-g", "daemon off;"]
