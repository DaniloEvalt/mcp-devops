FROM node:22-alpine AS backend-builder

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src/ ./src/

RUN npm run build

FROM node:22-alpine AS frontend-builder

WORKDIR /usr/src/app/web

COPY web/package*.json ./
RUN npm ci

COPY web/ ./

RUN npm run build

FROM node:22-alpine

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=backend-builder /usr/src/app/build ./build/
COPY --from=frontend-builder /usr/src/app/web/dist ./web/dist/

ENV MCP_MODE=http
ENV MCP_PORT=3000

EXPOSE 3000

CMD ["npm", "run", "start:http"]
