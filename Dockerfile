FROM --platform=linux/amd64 node:22-slim AS builder

WORKDIR /app

# 락파일까지 복사해 CI(npm ci)가 검증한 의존성 버전 그대로 설치한다.
# package.json만 복사하면 락파일만 바뀐 보안 업데이트가 Docker 캐시 때문에 빠질 수 있다.
COPY package.json package-lock.json ./

RUN npm ci --no-audit

COPY . .
# COPY .env.production .env.production

ENV NODE_ENV=production
ENV PORT=9008

RUN npm run build

EXPOSE 9008

CMD ["npm", "start"]