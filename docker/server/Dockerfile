FROM node:24-alpine AS packages
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/client/package.json apps/client/
COPY apps/server/package.json apps/server/
COPY packages/core/package.json packages/core/
COPY packages/static-checks/package.json packages/static-checks/

FROM node:24-alpine AS speech
WORKDIR /app/apps/client
COPY apps/client/download-speech-files.script.ts ./
COPY apps/client/src/announcement/speech-files.json src/announcement/
RUN node download-speech-files.script.ts

FROM packages AS web
RUN npm ci --ignore-scripts
COPY package.json tsconfig.base.json ./
COPY apps/client apps/client
COPY packages/core packages/core
COPY --from=speech /app/apps/client/public/speech apps/client/public/speech
RUN npm run build:web --workspace @run-my-day/client && rm -r apps/client/dist/speech

FROM packages AS server-packages
RUN npm ci --ignore-scripts --omit=dev --workspace @run-my-day/server --workspace @run-my-day/core

FROM node:24-alpine
RUN apk add --no-cache age postgresql18-client tini
ENV NODE_ENV=production
ENV WEB_DIRECTORY=../client/dist
ENV PATH=/app/node_modules/.bin:$PATH
WORKDIR /app/apps/server
COPY --from=speech /app/apps/client/public/speech /app/apps/client/dist/speech
COPY --from=server-packages /app/node_modules /app/node_modules
COPY package.json .env.schema /app/
COPY packages/core /app/packages/core
COPY apps/server /app/apps/server
COPY --from=web /app/apps/client/dist /app/apps/client/dist
USER node
ENTRYPOINT ["/sbin/tini", "-g", "--"]
CMD ["tsx", "--import", "./src/instrument.script.ts", "src/main.script.ts"]
