# Build stage
FROM node:22-alpine AS builder

WORKDIR /usr/src/app

# Copy package files for dependency installation
COPY package*.json ./
RUN npm ci

# Copy TypeScript config and source code
COPY tsconfig.json ./
COPY src/ ./src/

# Build the application
RUN npm run build

# Production stage
FROM node:22-alpine

WORKDIR /usr/src/app

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm ci --omit=dev

# Copy built files from the builder stage
COPY --from=builder /usr/src/app/build ./build/

# Set environment variables to run in HTTP mode by default
ENV MCP_MODE=http
ENV MCP_PORT=3000

# Expose the default port
EXPOSE 3000

# Start the server in HTTP mode
CMD ["npm", "run", "start:http"]
