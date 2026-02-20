FROM node:22-alpine AS backend-builder

RUN apk add --no-cache python3 make g++

WORKDIR /usr/src/app

COPY package.json ./
RUN npm install

COPY tsconfig.json ./
COPY src/ ./src/

RUN npm run build

RUN rm -rf node_modules && npm install --omit=dev

FROM node:22-alpine AS frontend-builder

WORKDIR /usr/src/app/web

COPY web/package.json ./
RUN npm install

COPY web/ ./

RUN npm run build

FROM node:22-alpine

WORKDIR /usr/src/app

COPY --from=backend-builder /usr/src/app/build ./build/
COPY --from=backend-builder /usr/src/app/node_modules ./node_modules/
COPY --from=backend-builder /usr/src/app/package.json ./package.json
COPY --from=frontend-builder /usr/src/app/web/dist ./web/dist/

ENV MCP_MODE=http
ENV MCP_PORT=3000

EXPOSE 3000

CMD ["node", "build/index.js", "--http"]
