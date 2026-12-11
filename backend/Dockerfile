FROM node:20-slim

ENV NODE_ENV=production
WORKDIR /app

COPY backend/package*.json ./
RUN npm install --omit=dev

COPY backend/ ./

EXPOSE 5000

CMD ["node", "server.js"]
