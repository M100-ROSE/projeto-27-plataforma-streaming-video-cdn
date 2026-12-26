# Front-end — NuvemPlay (Projeto 27 · Plataforma de Streaming de Vídeo com CDN)

Interface em **React 18 + Vite 5** (JavaScript puro, sem TypeScript) para streaming de vídeo com CDN simulada.

## Funcionalidades

- Catálogo de vídeos com busca e filtro por gênero.
- Player de vídeo (`src/components/PlayerVideo.jsx`) usando o `manifestUrl` retornado pela API.
- Cadastro de novos vídeos (`src/components/CadastroVideo.jsx`).
- Painel de status da CDN (`src/components/StatusCdn.jsx`): nós, latência, cache hit, banda.
- Modo de demonstração: se a API não responder, usa catálogo local.

## Como rodar

Pré-requisito: Node.js 20+ e npm. O backend precisa estar rodando em `http://localhost:8080` (veja o [README da raiz](../README.md)).

```bash
cd frontend
npm install
npm run dev
# Abra http://localhost:5173
```

| Script | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento do Vite em http://localhost:5173 |
| `npm run build` | Build de produção em `dist/` |
| `npm run preview` | Serve o build de produção em http://localhost:5173 |

## Variáveis de ambiente

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8080` | URL base da API. Defina em `frontend/.env` (ex.: `VITE_API_URL=http://localhost:8080`) ou como build arg no Docker |

## Estrutura

```
frontend/
├── src/
│   ├── main.jsx                      # ponto de entrada React
│   ├── App.jsx                       # tela principal (catálogo, rotas por hash, estado)
│   ├── api.js                        # cliente HTTP e helpers (API_URL, resolverUrl, formatarTempo)
│   ├── components/
│   │   ├── CadastroVideo.jsx         # formulário de cadastro de vídeo
│   │   ├── PlayerVideo.jsx           # player de vídeo
│   │   └── StatusCdn.jsx             # painel de status da CDN
│   └── index.css                     # estilos
├── index.html
├── vite.config.js
├── package.json
├── Dockerfile · nginx.conf           # build Vite + nginx na porta 80
└── README.md
```

## API consumida

| Método | Rota | Uso no app |
| --- | --- | --- |
| GET | `/api/videos` | Catálogo de vídeos |
| POST | `/api/videos` | Cadastrar vídeo com `{ titulo, descricao, genero, manifest_url, thumbnail }` (ver observação) |
| GET | `/api/cdn/status` | Status da CDN |
| GET | `/api/videos/{id}/manifest` | Manifesto HLS (via `manifestUrl` retornado pela API) |

> **Observação (revisão de QA):** o cadastro não envia `duracaoSeg`, que é obrigatório na API (que responde `400`), e a lista lê `duracao` enquanto a API devolve `duracaoSeg`. Veja "Pendências conhecidas" no [README da raiz](../README.md).

## Docker

```bash
docker build -t nuvemplay-frontend .
docker run --rm -p 5173:80 nuvemplay-frontend
```

Para apontar para outro backend no build: `docker build --build-arg VITE_API_URL=http://localhost:8080 -t nuvemplay-frontend .`

## O que foi testado

- Este front-end **não foi buildado** nem executado neste fechamento (`npm install`/`npm run build` não rodaram); foi feita apenas revisão de código.
