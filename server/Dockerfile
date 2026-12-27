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
ARG BUILD_REVISION
RUN if [ -n "$BUILD_REVISION" ]; then echo "$BUILD_REVISION" | grep -Eq '^[0-9a-f]{40}$' || exit 1; fi \
    && printf '%s' "$BUILD_REVISION" > /app/server/dist/build-revision.txt
FROM node:22.20.0-bookworm-slim
WORKDIR /app/server
ENV NODE_ENV=production
COPY --from=build /app/server/package.json ./
COPY --from=build /app/server/package-lock.json ./
RUN npm install --global npm@10.9.2 && npm ci --omit=dev
COPY --from=build /app/node_modules/@kuntay /app/node_modules/@kuntay
COPY --from=build /app/server/dist ./dist
COPY --from=build /app/server/migrations ./migrations
ARG BUILD_REVISION
LABEL org.opencontainers.image.revision=$BUILD_REVISION
USER node
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+ (process.env.PORT||8080) +'/health/live',{signal:AbortSignal.timeout(3000)}).then(r=>{if(!r.ok)process.exitCode=1}).catch(()=>{process.exitCode=1})"
EXPOSE 8080
CMD ["node","dist/index.js"]
