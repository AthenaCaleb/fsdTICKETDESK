# --- deps stage: install production dependencies only ---
FROM node:18-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

# --- runtime stage ---
FROM node:18-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN mkdir -p uploads logs && \
    addgroup -S ticketdesk && adduser -S ticketdesk -G ticketdesk && \
    chown -R ticketdesk:ticketdesk /app

USER ticketdesk

EXPOSE 5000

CMD ["node", "server.js"]
