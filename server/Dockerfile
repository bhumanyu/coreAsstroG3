# Build from repository root: docker build -f server/Dockerfile .
FROM node:22.20.0-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm install --global npm@10.9.2 && npm ci
COPY server/package.json server/package-lock.json server/
RUN npm --prefix server ci
COPY src src
COPY server server
RUN npm --prefix server run build
FROM node:22.20.0-bookworm-slim
WORKDIR /app/server
ENV NODE_ENV=production
COPY --from=build /app/server/package.json ./
COPY --from=build /app/server/package-lock.json ./
RUN npm install --global npm@10.9.2 && npm ci --omit=dev
COPY --from=build /app/node_modules/@kuntay /app/node_modules/@kuntay
COPY --from=build /app/server/dist ./dist
COPY --from=build /app/server/migrations ./migrations
USER node
EXPOSE 8080
CMD ["node","dist/index.js"]
