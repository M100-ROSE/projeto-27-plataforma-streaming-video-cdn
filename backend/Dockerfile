# syntax=docker/dockerfile:1

FROM golang:1.22-alpine AS builder
WORKDIR /app

COPY go.mod ./
COPY *.go ./

RUN go mod tidy && CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/servidor .

FROM alpine:3.20
WORKDIR /app

RUN apk add --no-cache ca-certificates tzdata
COPY --from=builder /out/servidor /usr/local/bin/servidor

ENV PORT=8080
ENV DATA_FILE=/app/dados/videos.json
ENV GIN_MODE=release
EXPOSE 8080

CMD ["servidor"]
