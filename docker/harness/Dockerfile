FROM dopplerhq/cli:3 AS doppler

FROM node:24-bookworm-slim
ARG PLAYWRIGHT_VERSION
RUN apt-get update \
  && apt-get install --yes --no-install-recommends ca-certificates git \
  && npx --yes playwright@${PLAYWRIGHT_VERSION} install --with-deps chromium \
  && rm -rf /var/lib/apt/lists/* /root/.npm
COPY --from=doppler /bin/doppler /usr/local/bin/doppler
WORKDIR /app
