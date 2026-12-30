FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.json ./
COPY scripts ./scripts
COPY src ./src
RUN npm ci && npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
LABEL io.modelcontextprotocol.server.name="io.github.deep-velocity/velocitybids-benchmarks-mcp"
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY data ./data
COPY LICENSE LICENSE-DATA ./
USER node
ENTRYPOINT ["node", "dist/index.js"]
