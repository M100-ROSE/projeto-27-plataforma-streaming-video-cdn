# Projeto 27 — Plataforma de Streaming de Vídeo com CDN (NuvemPlay)

Aplicação full-stack de streaming de vídeo com **CDN (mock)**: o front-end **NuvemPlay** exibe o catálogo de vídeos, player com manifesto HLS simulado, cadastro de novos vídeos e um painel de status da CDN (nós, latência, cache hit, banda). Se a API não responder, entra em modo de demonstração local.

> O backend é um **mock**: o catálogo inicial tem 4 vídeos seed (mais os cadastrados, persistidos em JSON), o manifesto HLS e as URLs de CDN são gerados como texto fictício. Não há transcodificação nem entrega real de vídeo.

## Stack

| Camada | Tecnologia | Porta padrão |
| --- | --- | --- |
| Front-end | React 18 + Vite 5 (JavaScript) | 5173 (dev) · 80 no container nginx (mapeada para 5173) |
| Back-end | Go 1.22 + Gin 1.10 | 8080 |

## Estrutura de pastas

```
projeto-27-plataforma-streaming-video-cdn/
├── backend/                  # API Go + Gin
│   ├── main.go               # bootstrap, CORS, rotas /api
│   ├── models.go · store.go · handlers.go
│   ├── go.mod
│   ├── Dockerfile
│   └── README.md            # documentação completa da API
├── frontend/                 # NuvemPlay (React + Vite)
│   ├── src/                  # App.jsx, api.js, main.jsx, index.css
│   │   └── components/       # CadastroVideo.jsx, PlayerVideo.jsx, StatusCdn.jsx
│   ├── package.json
│   ├── Dockerfile · nginx.conf
│   └── README.md
├── docker-compose.yml
├── .gitignore
└── README.md
```

## Como rodar localmente

### Back-end (porta 8080)

Pré-requisito: Go 1.22+.

```bash
cd backend
go mod tidy
go run .
# API: http://localhost:8080/api/health
```

Não há testes Go no repositório; verificação sugerida: `go vet ./...`

### Front-end (porta 5173)

Pré-requisito: Node.js 20+ e npm.

```bash
cd frontend
npm install
npm run dev
# Abra http://localhost:5173
```

Outros scripts: `npm run build` (gera `dist/`) e `npm run preview` (serve o build em http://localhost:5173).

## Como rodar com Docker Compose

```bash
docker compose up --build
```

- Backend: http://localhost:8080
- Frontend (nginx): http://localhost:5173

O `docker-compose.yml` sobe `backend` (build `./backend`, porta `8080:8080`, `PORT=8080`) e `frontend` (build `./frontend`, porta `5173:80`).

## Variáveis de ambiente

| Onde | Variável | Padrão | Descrição |
| --- | --- | --- | --- |
| backend | `PORT` | `8080` | Porta HTTP da API |
| backend | `DATA_FILE` | `dados/videos.json` | Arquivo JSON de persistência do catálogo (no container: `/app/dados/videos.json`) |
| backend | `GIN_MODE` | `debug` | Use `release` em produção (o compose já define `release`) |
| frontend (build) | `VITE_API_URL` | `http://localhost:8080` | URL base da API embutida no build do Vite |

## Endpoints principais

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| GET | `/api/videos` | Catálogo (query opcional `?genero=` e `?q=`) |
| GET | `/api/videos/{id}` | Detalhe do vídeo |
| GET | `/api/videos/{id}/manifest` | Manifesto HLS mock (master playlist + qualidades) |
| POST | `/api/videos` | Cadastra vídeo `{ titulo, descricao, genero, duracaoSeg, ano, qualidadeMaxima }` |
| GET | `/api/cdn/status` | Status mock da CDN (nós, latência, cache hit, banda) |

Contratos completos, exemplos de payload e códigos de erro: [backend/README.md](backend/README.md).

## O que foi testado

- **Back-end (Go/Gin):** não compilado nem testado neste fechamento — `go` não está instalado nesta máquina. `go vet ./...` e `go run .` ficam pendentes de um ambiente com Go 1.22+.
- **Front-end (Vite/React):** não buildado (`npm install`/`npm run build` não foram executados); apenas revisão de código.
- **Docker Compose:** não executado neste fechamento.
- **Revisão de código:** feita (ver pendências abaixo).

### Pendências conhecidas (achadas na revisão)

- **Cadastro de vídeo falha com 400:** o formulário envia `{ titulo, descricao, genero, manifest_url, thumbnail }` (`frontend/src/components/CadastroVideo.jsx:65-71`), sem o campo obrigatório `duracaoSeg` que a API valida (`backend/store.go:245-246`). Erros que não sejam de rede são repassados ao usuário, então o cadastro pela interface não conclui.
- **Duração não é lida no catálogo:** o backend devolve `duracaoSeg` (modelo `Video`), mas `normalizarVideo()` lê `duracao`/`duration`/`duracao_segundos`/`duracaoSegundos` (`frontend/src/App.jsx:110`), então vídeos vindos da API aparecem com duração 0. `manifestUrl` e o status da CDN usam os campos corretos. Não corrigido neste fechamento — o código é de outra equipe.

## Documentação interna

- [backend/README.md](backend/README.md) — API, variáveis, endpoints, testes
- [frontend/README.md](frontend/README.md) — front-end NuvemPlay, scripts e variáveis
