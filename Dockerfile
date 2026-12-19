FROM node:22-slim

WORKDIR /app

# Build React client
COPY client/package*.json ./client/
RUN npm ci --prefix client
COPY client/ ./client/
RUN npm run build --prefix client

# Install server dependencies
COPY server/package*.json ./server/
RUN npm ci --prefix server --omit=dev
COPY server/ ./server/

ENV NODE_ENV=production
ENV PORT=5000

EXPOSE 5000
CMD ["node", "server/src/server.js"]
