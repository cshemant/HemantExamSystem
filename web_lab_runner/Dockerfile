FROM node:22-bookworm-slim
WORKDIR /opt/lwh
RUN npm install --omit=dev --ignore-scripts --no-audit --no-fund express@5.1.0
COPY harness.cjs bridge.cjs /opt/lwh/
USER node
ENTRYPOINT ["node", "/opt/lwh/harness.cjs"]
