# Backend — Plataforma de Streaming de Vídeo com CDN (mock)

API em **Go + Gin** (porta padrão `8080`) para streaming de vídeo com CDN mock.
O catálogo inicial tem 4 vídeos seed; vídeos cadastrados via `POST /api/videos` são persistidos em JSON (`DATA_FILE`, padrão `dados/videos.json`).
Não há transcodificação nem entrega real: o manifesto HLS e as URLs de CDN são gerados como mock.

## Variáveis de ambiente

| Variável    | Padrão              | Descrição                       |
|-------------|---------------------|---------------------------------|
| `PORT`      | `8080`              | Porta HTTP                      |
| `DATA_FILE` | `dados/videos.json` | Arquivo JSON do catálogo        |
| `GIN_MODE`  | `debug`             | Use `release` em produção       |

## Como executar

```bash
go mod tidy
go run .
# ou
docker build -t streaming-video-cdn-backend . && docker run -p 8080:8080 streaming-video-cdn-backend
```

## Endpoints

### `GET /api/health`
→ `200` `{ "status": "ok", "servico": "plataforma-streaming-video-cdn", "versao": "1.0.0", "totalVideos": 4, "timestamp": "..." }`

### `GET /api/videos`
Query opcional: `?genero=documentario` e `?q=go` (busca em título, descrição e gênero).
→ `200` `{ "total": 4, "videos": [Video, ...] }`

### `GET /api/videos/{id}`
→ `200` `Video` · `404` `{ "erro": "vídeo '...' não encontrado" }`

### `GET /api/videos/{id}/manifest`
Manifesto HLS mock (master playlist em texto + variantes):
```json
{
  "videoId": "video-002",
  "titulo": "Curta: Maré",
  "tipo": "hls",
  "masterPlaylistUrl": "https://cdn.mock.local/hls/video-002/master.m3u8",
  "masterPlaylist": "#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x360\nhttps://cdn.mock.local/hls/video-002/360p/index.m3u8\n...",
  "qualidades": [
    { "rotulo": "360p", "resolucao": "640x360", "largura": 640, "altura": 360, "bitrateKbps": 800, "playlistUrl": "https://cdn.mock.local/hls/video-002/360p/index.m3u8", "totalSegmentos": 150 }
  ],
  "duracaoSeg": 900,
  "segmentoDuracaoSeg": 6,
  "geradoEm": "2026-01-01T12:00:00Z"
}
```
As qualidades vão de `360p` até a `qualidadeMaxima` do vídeo (escada: 360p, 480p, 720p, 1080p, 1440p, 2160p). → `404` se o vídeo não existir.

### `POST /api/videos`
Corpo:
```json
{
  "titulo": "Meu vídeo",
  "descricao": "Descrição opcional",
  "genero": "viagem",
  "duracaoSeg": 600,
  "ano": 2026,
  "qualidadeMaxima": "1080p"
}
```
- `titulo`: obrigatório, até 120 caracteres.
- `descricao`: opcional, até 500 caracteres.
- `genero`: opcional (padrão `geral`), até 40 caracteres, normalizado para minúsculas.
- `duracaoSeg`: obrigatório, inteiro entre `1` e `43200` (12h).
- `ano`: opcional (padrão ano atual), entre `1900` e ano atual + 1.
- `qualidadeMaxima`: opcional (padrão `1080p`); aceita `480p`, `720p`, `1080p`, `1440p`, `2160p` e aliases `hd`, `fullhd`/`fhd`, `2k`/`qhd`, `4k`/`uhd`.

→ `201` `Video` com `status: "pronto"`, `visualizacoes: 0` e `manifestUrl`.

### `GET /api/cdn/status`
→ `200`
```json
{
  "status": "operacional",
  "provedor": "CDN Mock Edge",
  "cacheHitRateGlobal": 95.3,
  "bandaMbps": 8420.5,
  "requisicoes24h": 1284307,
  "totalNos": 5,
  "nos": [ { "regiao": "São Paulo", "codigo": "br-sp", "latenciaMs": 12, "cacheHitRate": 97.4, "status": "operacional" } ],
  "atualizadoEm": "2026-01-01T12:00:00Z"
}
```

### Modelo `Video`
```json
{
  "id": "video-001", "titulo": "Horizonte de Concreto", "descricao": "...",
  "genero": "documentario", "duracaoSeg": 5400, "ano": 2024,
  "qualidadeMaxima": "2160p", "status": "pronto", "visualizacoes": 18420,
  "manifestUrl": "/api/videos/video-001/manifest",
  "criadoEm": "2026-01-15T12:00:00Z", "atualizadoEm": "2026-01-15T12:00:00Z"
}
```

Erros seguem `{ "erro": "mensagem" }` com `400`, `404` ou `500`. CORS liberado (`Access-Control-Allow-Origin: *`).

## Estrutura

```
main.go      # bootstrap, CORS, rotas /api
models.go    # Video, RequisicaoVideo, ManifestoHLS, QualidadeHLS, CDNStatus, NoCDN
store.go     # catálogo seed, validação e persistência JSON
handlers.go  # handlers HTTP + geração do manifesto HLS mock + status da CDN
go.mod       # módulo + dependência gin
```

## Testes

Não há `go` instalado neste ambiente, então o projeto não foi compilado nem testado aqui.
Com Go 1.22+: `go vet ./...` e `go run .`; smoke test manual: `curl http://localhost:8080/api/health` e `curl http://localhost:8080/api/videos/video-002/manifest`.
