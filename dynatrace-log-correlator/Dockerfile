FROM node:18-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --omit=dev

COPY src ./src
COPY test.js .
COPY .env.example .env

CMD ["node", "test.js"]