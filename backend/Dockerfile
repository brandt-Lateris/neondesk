FROM node:20-alpine

WORKDIR /app

# Install dependencies first for better layer caching
COPY package*.json ./
RUN npm ci --production

# Copy application source
COPY src/ ./src/

EXPOSE 3001

ENV NODE_ENV=production
ENV PORT=3001
ENV API_PREFIX=/neondesk/api

CMD ["node", "src/server.js"]
