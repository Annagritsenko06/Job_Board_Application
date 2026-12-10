
FROM node:20-slim

WORKDIR /app

RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

COPY package*.json ./

RUN npm ci

COPY tsconfig.json ./
COPY server.ts ./
COPY routes.ts ./
COPY config ./config
COPY controllers ./controllers
COPY middleware ./middleware
COPY migrations ./migrations
COPY models ./models
COPY repositories ./repositories
COPY realtime ./realtime
COPY scripts ./scripts
COPY seeds ./seeds
COPY services ./services
COPY utils ./utils

RUN npm run build

EXPOSE 3001

CMD ["npm", "start"]
