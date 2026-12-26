import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, API_URL, resolverUrl, formatarTempo, GENEROS_VIDEO } from './api.js'
import PlayerVideo from './components/PlayerVideo.jsx'
import StatusCdn from './components/StatusCdn.jsx'
import CadastroVideo from './components/CadastroVideo.jsx'

const MOCK_VIDEOS = [
  {
    id: 'mock-1',
    titulo: 'Aurora Boreal em 4K',
    descricao:
      'Um passeio visual pelas luzes do norte registradas na Islândia durante o inverno, com narração sobre o fenômeno.',
    genero: 'Documentário',
    duracao: 312,
    manifestUrl: '/cdn/mock/aurora/master.m3u8',
    thumbnail: '',
    criadoEm: '2026-12-18T19:00:00Z',
    demo: true,
  },
  {
    id: 'mock-2',
    titulo: 'Curta: Último Trem',
    descricao:
      'Em uma estação vazia, duas desconhecidas descobrem que perderam o mesmo trem — e talvez a mesma história.',
    genero: 'Curta',
    duracao: 845,
    manifestUrl: '/cdn/mock/ultimo-trem/master.m3u8',
    thumbnail: '',
    criadoEm: '2026-12-20T14:30:00Z',
    demo: true,
  },
  {
    id: 'mock-3',
    titulo: 'Show ao Vivo — Palco Sul',
    descricao: 'Apresentação completa da banda Horizonte no festival Palco Sul, gravada em multicâmera.',
    genero: 'Música',
    duracao: 3720,
    manifestUrl: '/cdn/mock/palco-sul/master.m3u8',
    thumbnail: '',
    criadoEm: '2026-12-21T22:10:00Z',
    demo: true,
  },
  {
    id: 'mock-4',
    titulo: 'Série: Cidade Submersa — Ep. 1',
    descricao: 'Primeiro episódio da série sobre uma cidade que reaparece depois de décadas debaixo d’água.',
    genero: 'Série',
    duracao: 1680,
    manifestUrl: '/cdn/mock/cidade-submersa/ep1.m3u8',
    thumbnail: '',
    criadoEm: '2026-12-22T09:00:00Z',
    demo: true,
  },
  {
    id: 'mock-5',
    titulo: 'Making of: Bastidores da Animação',
    descricao: 'Do storyboard ao render final: a equipe conta como cada cena foi construída.',
    genero: 'Bastidores',
    duracao: 456,
    manifestUrl: '/cdn/mock/making-of/master.m3u8',
    thumbnail: '',
    criadoEm: '2026-12-23T16:20:00Z',
    demo: true,
  },
  {
    id: 'mock-6',
    titulo: 'Natureza: Cerrado ao Amanhecer',
    descricao: 'A fauna e a flora do cerrado despertando com os primeiros raios de sol.',
    genero: 'Documentário',
    duracao: 540,
    manifestUrl: '/cdn/mock/cerrado/master.m3u8',
    thumbnail: '',
    criadoEm: '2026-12-24T05:45:00Z',
    demo: true,
  },
]

const MOCK_CDN = {
  nivel: 'online',
  textoStatus: 'online (demonstração)',
  demo: true,
  regioes: [
    { id: 'br-sp', nome: 'São Paulo (BR)', nivel: 'online', textoStatus: 'online', latencia: 18, carga: 42 },
    { id: 'us-east', nome: 'Virgínia (EUA)', nivel: 'online', textoStatus: 'online', latencia: 96, carga: 57 },
    { id: 'eu-west', nome: 'Lisboa (PT)', nivel: 'degradado', textoStatus: 'degradado', latencia: 184, carga: 88 },
  ],
  metricas: {
    uptime: 99.95,
    latenciaMedia: 52,
    cacheHit: 94.2,
    banda: 1250,
    solicitacoes: 184320,
    atualizadoEm: null,
  },
}

function numOuNull(valor) {
  if (valor === null || valor === undefined || valor === '') return null
  const n = Number(valor)
  return Number.isFinite(n) ? n : null
}

function textoOuNull(valor) {
  if (valor === null || valor === undefined || valor === '') return null
  return typeof valor === 'number' ? valor : String(valor)
}

function normalizarVideo(v, i = 0) {
  const o = v && typeof v === 'object' ? v : {}
  const duracao = numOuNull(o.duracao ?? o.duration ?? o.duracao_segundos ?? o.duracaoSegundos)
  return {
    id: String(o.id ?? o._id ?? o.uuid ?? `video-${i}`),
    titulo: o.titulo ?? o.title ?? o.nome ?? 'Vídeo sem título',
    descricao: o.descricao ?? o.description ?? o.sinopse ?? '',
    genero: o.genero ?? o.genre ?? o.categoria ?? 'Geral',
    duracao: duracao && duracao > 0 ? Math.round(duracao) : 0,
    manifestUrl: o.manifest_url ?? o.manifestUrl ?? o.manifest ?? o.url ?? o.stream_url ?? o.hls_url ?? '',
    thumbnail: o.thumbnail ?? o.thumb ?? o.capa ?? o.poster ?? o.imagem ?? '',
    criadoEm: o.criado_em ?? o.created_at ?? o.criadoEm ?? null,
    demo: Boolean(o.demo),
  }
}

function normalizarStatusCdn(d) {
  const o = d && typeof d === 'object' ? d : {}
  const brutoStatus = String(
    o.status ?? o.estado ?? (o.online === true ? 'online' : o.online === false ? 'offline' : 'desconhecido'),
  ).trim()
  const s = brutoStatus.toLowerCase()
  const ehOnline = ['online', 'ok', 'ativo', 'active', 'healthy', 'operacional', 'up'].some((t) => s.includes(t))
  const ehDegradado = ['degrad', 'lento', 'parcial', 'warning', 'instavel', 'instável', 'slow'].some((t) => s.includes(t))
  const nivel = ehOnline ? 'online' : ehDegradado ? 'degradado' : 'offline'

  const brutas = o.regioes ?? o.regions ?? o.nos ?? o.nodes ?? o.pops ?? []
  const regioes = Array.isArray(brutas)
    ? brutas.map((r, i) => {
        const x = r && typeof r === 'object' ? r : { nome: String(r) }
        const sr = String(x.status ?? x.estado ?? 'desconhecido').toLowerCase()
        const rOnline = ['online', 'ok', 'ativo', 'active', 'healthy', 'operacional', 'up'].some((t) => sr.includes(t))
        const rDegradado = ['degrad', 'lento', 'parcial', 'warning', 'slow'].some((t) => sr.includes(t))
        const latencia = numOuNull(x.latencia_ms ?? x.latency_ms ?? x.latencia ?? x.latency)
        const carga = numOuNull(x.carga ?? x.load ?? x.uso_percentual ?? x.carga_percentual)
        return {
          id: String(x.id ?? x.codigo ?? x.code ?? x.regiao ?? x.region ?? i),
          nome: x.nome ?? x.name ?? x.regiao ?? x.region ?? x.local ?? x.pop ?? `Região ${i + 1}`,
          nivel: rOnline ? 'online' : rDegradado ? 'degradado' : 'offline',
          textoStatus: String(x.status ?? x.estado ?? 'desconhecido'),
          latencia: latencia === null ? null : Math.round(latencia),
          carga: carga === null ? null : Math.round(carga),
        }
      })
    : []

  return {
    nivel,
    textoStatus: brutoStatus,
    demo: false,
    regioes,
    metricas: {
      uptime: textoOuNull(o.uptime ?? o.disponibilidade ?? o.disponibilidade_percentual ?? o.uptime_percentual),
      latenciaMedia: numOuNull(o.latencia_media_ms ?? o.latenciaMediaMs ?? o.latencia_ms ?? o.latency_ms),
      cacheHit: numOuNull(o.cache_hit_rate ?? o.cache_hit ?? o.hit_rate ?? o.cacheHit ?? o.aproveitamento_cache),
      banda: numOuNull(o.banda_mbps ?? o.bandaMbps ?? o.throughput_mbps ?? o.bandwidth_mbps ?? o.trafego_mbps),
      solicitacoes: numOuNull(o.solicitacoes ?? o.requests ?? o.total_requisicoes),
      atualizadoEm: o.atualizado_em ?? o.updated_at ?? o.ultima_atualizacao ?? null,
    },
  }
}

function lerRota() {
  const h = window.location.hash.replace(/^#/, '')
  if (h.startsWith('/video/')) {
    const id = decodeURIComponent(h.slice('/video/'.length).split('?')[0])
    if (id) return { nome: 'video', id }
  }
  if (h === '/cadastro') return { nome: 'cadastro' }
  return { nome: 'home' }
}

function usarRotaHash() {
  const [rota, setRota] = useState(lerRota)
  useEffect(() => {
    const aoMudar = () => setRota(lerRota())
    window.addEventListener('hashchange', aoMudar)
    return () => window.removeEventListener('hashchange', aoMudar)
  }, [])
  return rota
}

function formatarData(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(d)
}

const GRADIENTES_THUMB = [
  'linear-gradient(135deg, #1d4ed8, #7c3aed)',
  'linear-gradient(135deg, #0ea5e9, #10b981)',
  'linear-gradient(135deg, #f97316, #db2777)',
  'linear-gradient(135deg, #8b5cf6, #06b6d4)',
  'linear-gradient(135deg, #ef4444, #f59e0b)',
  'linear-gradient(135deg, #0f766e, #1e3a8a)',
]

function Thumb({ video, className = '' }) {
  const [falhou, setFalhou] = useState(false)
  const url = resolverUrl(video.thumbnail)
  let soma = 0
  for (let i = 0; i < video.id.length; i += 1) soma += video.id.charCodeAt(i)
  const gradiente = GRADIENTES_THUMB[soma % GRADIENTES_THUMB.length]

  if (url && !falhou) {
    return (
      <div className={`thumb ${className}`}>
        <img src={url} alt="" loading="lazy" onError={() => setFalhou(true)} />
      </div>
    )
  }
  return (
    <div className={`thumb thumb-fallback ${className}`} style={{ background: gradiente }} aria-hidden="true">
      <span className="thumb-letra">{String(video.titulo || '?').charAt(0).toUpperCase()}</span>
    </div>
  )
}

export default function App() {
  const rota = usarRotaHash()

  const [videos, setVideos] = useState([])
  const [carregandoVideos, setCarregandoVideos] = useState(true)
  const [erroVideos, setErroVideos] = useState('')
  const [usandoMockVideos, setUsandoMockVideos] = useState(false)

  const [cdn, setCdn] = useState(null)
  const [carregandoCdn, setCarregandoCdn] = useState(true)
  const [erroCdn, setErroCdn] = useState('')
  const [usandoMockCdn, setUsandoMockCdn] = useState(false)

  const [busca, setBusca] = useState('')
  const [filtroGenero, setFiltroGenero] = useState('todos')
  const [avisoGlobal, setAvisoGlobal] = useState('')

  const carregarVideos = useCallback(async () => {
    setCarregandoVideos(true)
    try {
      const data = await api.listarVideos()
      const bruto = Array.isArray(data) ? data : data?.videos || data?.items || data?.data || []
      setVideos(bruto.map(normalizarVideo))
      setUsandoMockVideos(false)
      setErroVideos('')
    } catch (err) {
      setVideos((atual) => (atual.length > 0 ? atual : MOCK_VIDEOS))
      setUsandoMockVideos(true)
      setErroVideos(err?.message || 'Falha ao carregar os vídeos.')
    } finally {
      setCarregandoVideos(false)
    }
  }, [])

  const carregarCdn = useCallback(async () => {
    setCarregandoCdn(true)
    try {
      const data = await api.statusCdn()
      setCdn(normalizarStatusCdn(data))
      setUsandoMockCdn(false)
      setErroCdn('')
    } catch (err) {
      setCdn(MOCK_CDN)
      setUsandoMockCdn(true)
      setErroCdn(err?.message || 'Falha ao consultar a CDN.')
    } finally {
      setCarregandoCdn(false)
    }
  }, [])

  useEffect(() => {
    carregarVideos()
    carregarCdn()
  }, [carregarVideos, carregarCdn])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [rota.nome, rota.id])

  const generosDisponiveis = useMemo(() => {
    const set = new Set([...GENEROS_VIDEO, ...videos.map((v) => v.genero).filter(Boolean)])
    return Array.from(set)
  }, [videos])

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return videos.filter((v) => {
      const okGenero = filtroGenero === 'todos' || v.genero === filtroGenero
      const okBusca =
        !termo ||
        v.titulo.toLowerCase().includes(termo) ||
        String(v.descricao || '').toLowerCase().includes(termo)
      return okGenero && okBusca
    })
  }, [videos, busca, filtroGenero])

  async function cadastrarVideo(payload) {
    try {
      const resp = await api.criarVideo(payload)
      const bruto = resp?.video ?? resp?.item ?? (resp && typeof resp === 'object' ? resp : {})
      const novo = normalizarVideo({ ...payload, ...bruto }, 0)
      setVideos((atual) => [novo, ...atual.filter((v) => v.id !== novo.id)])
      return { video: novo, aviso: '' }
    } catch (err) {
      const msg = err?.message || 'erro desconhecido'
      const erroDeRede = /conectar à API|Tempo esgotado/i.test(msg)
      if (!erroDeRede) throw err
      const local = normalizarVideo(
        { ...payload, id: `local-${Date.now()}`, criadoEm: new Date().toISOString(), demo: true },
        0,
      )
      setVideos((atual) => [local, ...atual])
      return {
        video: local,
        aviso: `API indisponível (${msg}). O vídeo foi cadastrado apenas neste navegador e ficará disponível até a página ser recarregada.`,
      }
    }
  }

  function aoConcluirCadastro(video, aviso) {
    setAvisoGlobal(aviso || '')
    window.location.hash = `#/video/${encodeURIComponent(video.id)}`
  }

  const videoAtual = rota.nome === 'video' ? videos.find((v) => v.id === rota.id) || null : null
  const nivelCdn = cdn?.nivel || 'offline'
  const rotuloCdn = nivelCdn === 'online' ? 'Online' : nivelCdn === 'degradado' ? 'Degradado' : 'Offline'

  const relacionados = useMemo(() => {
    if (!videoAtual) return []
    const outros = videos.filter((v) => v.id !== videoAtual.id)
    const mesmoGenero = outros.filter((v) => v.genero === videoAtual.genero)
    const restantes = outros.filter((v) => v.genero !== videoAtual.genero)
    return [...mesmoGenero, ...restantes].slice(0, 4)
  }, [videos, videoAtual])

  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="#/" aria-label="NuvemPlay — ir para o catálogo">
          <span className="brand-mark" aria-hidden="true">
            ▶
          </span>
          <span className="brand-texto">
            <strong>NuvemPlay</strong>
            <small>Streaming de vídeo com entrega via CDN</small>
          </span>
        </a>

        <nav className="nav" aria-label="Navegação principal">
          <a
            className={`nav-link${rota.nome !== 'cadastro' ? ' is-active' : ''}`}
            href="#/"
            aria-current={rota.nome !== 'cadastro' ? 'page' : undefined}
          >
            Catálogo
          </a>
          <a
            className={`nav-link${rota.nome === 'cadastro' ? ' is-active' : ''}`}
            href="#/cadastro"
            aria-current={rota.nome === 'cadastro' ? 'page' : undefined}
          >
            Cadastrar vídeo
          </a>
        </nav>

        <span className="badge" title="Endereço do backend">
          API · {API_URL}
        </span>
      </header>

      <main className="container">
        {avisoGlobal && (
          <div className="alert alert-info alert-dismiss" role="status">
            <span>{avisoGlobal}</span>
            <button
              type="button"
              className="btn-fechar"
              onClick={() => setAvisoGlobal('')}
              aria-label="Fechar aviso"
            >
              ✕
            </button>
          </div>
        )}
        {usandoMockVideos && (
          <div className="alert alert-warn" role="status">
            API indisponível em <code>{API_URL}</code> ({erroVideos}). Exibindo catálogo de
            demonstração com manifests fictícios.
          </div>
        )}

        {rota.nome === 'home' && (
          <>
            <StatusCdn
              cdn={cdn}
              carregando={carregandoCdn}
              erro={erroCdn}
              usandoMock={usandoMockCdn}
              onAtualizar={carregarCdn}
            />

            <section className="card" aria-labelledby="titulo-catalogo">
              <div className="section-head">
                <div>
                  <h2 id="titulo-catalogo">Catálogo de vídeos</h2>
                  <p className="helper">Escolha um título para abrir o player e os detalhes.</p>
                </div>
                <div className="head-acoes">
                  {!carregandoVideos && (
                    <span className="helper" aria-live="polite">
                      {videos.length} {videos.length === 1 ? 'vídeo' : 'vídeos'}
                    </span>
                  )}
                  <a className="btn btn-primary btn-sm" href="#/cadastro">
                    ＋ Cadastrar vídeo
                  </a>
                </div>
              </div>

              <div className="filtros">
                <div className="field grow">
                  <label htmlFor="busca">Buscar</label>
                  <input
                    id="busca"
                    className="input"
                    type="search"
                    placeholder="Título ou descrição"
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="filtro-genero">Gênero</label>
                  <select
                    id="filtro-genero"
                    value={filtroGenero}
                    onChange={(e) => setFiltroGenero(e.target.value)}
                  >
                    <option value="todos">Todos</option>
                    {generosDisponiveis.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {carregandoVideos && videos.length === 0 ? (
                <div className="grid-videos" role="status" aria-label="Carregando vídeos">
                  <div className="skeleton sk-card" />
                  <div className="skeleton sk-card" />
                  <div className="skeleton sk-card" />
                  <div className="skeleton sk-card" />
                  <div className="skeleton sk-card" />
                  <div className="skeleton sk-card" />
                </div>
              ) : videos.length === 0 ? (
                <div className="empty">
                  <strong>Nenhum vídeo no catálogo</strong>
                  <p>Cadastre o primeiro vídeo para começar a transmitir.</p>
                  <a className="btn btn-primary btn-sm" href="#/cadastro">
                    Cadastrar vídeo
                  </a>
                </div>
              ) : filtrados.length === 0 ? (
                <div className="empty">
                  <strong>Nenhum resultado</strong>
                  <p>Ajuste a busca ou o filtro de gênero para ver outros vídeos.</p>
                </div>
              ) : (
                <ul className="grid-videos">
                  {filtrados.map((v) => (
                    <li key={v.id}>
                      <a
                        className="video-card"
                        href={`#/video/${encodeURIComponent(v.id)}`}
                        aria-label={`Abrir detalhes e player de ${v.titulo}`}
                      >
                        <div className="video-thumb-wrap">
                          <Thumb video={v} />
                          <span className="video-play" aria-hidden="true">
                            ▶
                          </span>
                          {v.duracao > 0 && (
                            <span className="video-dur" aria-hidden="true">
                              {formatarTempo(v.duracao)}
                            </span>
                          )}
                        </div>
                        <div className="video-info">
                          <span className="video-genero">{v.genero}</span>
                          <strong className="video-titulo">{v.titulo}</strong>
                          {v.descricao && <p className="video-desc">{v.descricao}</p>}
                        </div>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        {rota.nome === 'video' && (
          <>
            <a className="voltar" href="#/">
              ← Voltar ao catálogo
            </a>

            {videoAtual ? (
              <div className="detalhe-grid">
                <div className="detalhe-principal">
                  <PlayerVideo video={videoAtual} />

                  <section className="card" aria-labelledby="titulo-video">
                    <div className="detalhe-top">
                      <h2 id="titulo-video">{videoAtual.titulo}</h2>
                      <span className={`badge badge-cdn-${nivelCdn}`} title="Status atual da CDN">
                        CDN {rotuloCdn}
                      </span>
                    </div>

                    <ul className="tags" aria-label="Informações do vídeo">
                      <li className="chip">{videoAtual.genero}</li>
                      {videoAtual.duracao > 0 && (
                        <li className="chip">⏱ {formatarTempo(videoAtual.duracao)}</li>
                      )}
                      {videoAtual.criadoEm && (
                        <li className="chip">Publicado em {formatarData(videoAtual.criadoEm)}</li>
                      )}
                      {videoAtual.demo && <li className="chip chip-demo">demonstração</li>}
                    </ul>

                    <p className="detalhe-desc">
                      {videoAtual.descricao || 'Este vídeo ainda não tem descrição.'}
                    </p>

                    <dl className="detalhe-meta">
                      <div>
                        <dt>Manifest do streaming</dt>
                        <dd>
                          <code>{videoAtual.manifestUrl || '—'}</code>
                        </dd>
                      </div>
                      <div>
                        <dt>ID do vídeo</dt>
                        <dd>
                          <code>{videoAtual.id}</code>
                        </dd>
                      </div>
                    </dl>
                  </section>
                </div>

                <aside className="detalhe-lateral" aria-labelledby="titulo-relacionados">
                  <h2 id="titulo-relacionados">Continue assistindo</h2>
                  {relacionados.length === 0 ? (
                    <p className="helper">Nenhum outro vídeo no catálogo ainda.</p>
                  ) : (
                    <ul className="rel-list">
                      {relacionados.map((v) => (
                        <li key={v.id}>
                          <a
                            className="rel-item"
                            href={`#/video/${encodeURIComponent(v.id)}`}
                            aria-label={`Abrir ${v.titulo}`}
                          >
                            <Thumb video={v} className="thumb-sm" />
                            <span className="rel-info">
                              <strong>{v.titulo}</strong>
                              <span className="helper">
                                {v.genero}
                                {v.duracao > 0 ? ` · ${formatarTempo(v.duracao)}` : ''}
                              </span>
                            </span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </aside>
              </div>
            ) : carregandoVideos ? (
              <div className="empty">
                <strong>Carregando vídeo…</strong>
                <p>Buscando informações no catálogo.</p>
              </div>
            ) : (
              <div className="empty empty-page">
                <strong>Vídeo não encontrado</strong>
                <p>O vídeo que você tentou abrir não está no catálogo.</p>
                <a className="btn btn-primary btn-sm" href="#/">
                  Voltar ao catálogo
                </a>
              </div>
            )}
          </>
        )}

        {rota.nome === 'cadastro' && (
          <>
            <a className="voltar" href="#/">
              ← Voltar ao catálogo
            </a>

            <div className="cadastro-grid">
              <CadastroVideo onCadastrar={cadastrarVideo} onConcluir={aoConcluirCadastro} />

              <aside className="card dicas" aria-labelledby="titulo-dicas">
                <h2 id="titulo-dicas">Como o cadastro funciona</h2>
                <p className="helper">
                  O formulário envia um <code>POST /api/videos</code> com os dados abaixo. Ao
                  salvar, você é levado para a página do vídeo com o player.
                </p>
                <pre className="codigo" aria-label="Exemplo de corpo da requisição">
{`{
  "titulo": "Aurora Boreal em 4K",
  "descricao": "Documentário curto...",
  "genero": "Documentário",
  "manifest_url": "/streams/aurora/master.m3u8",
  "thumbnail": "/imagens/aurora.jpg"
}`}
                </pre>
                <ul className="dicas-lista">
                  <li>O manifest pode ser um caminho relativo do backend (ex.: HLS <code>.m3u8</code>) ou uma URL completa.</li>
                  <li>A miniatura é opcional: sem ela, geramos uma capa ilustrativa com a inicial do título.</li>
                  <li>Se a API estiver offline, o vídeo é adicionado apenas neste navegador e o player avisa que a fonte não carregou.</li>
                </ul>
              </aside>
            </div>
          </>
        )}
      </main>

      <footer className="footer">
        <p>NuvemPlay · front-end de demonstração · manifests de exemplo podem não ser reproduzíveis no navegador.</p>
      </footer>
    </div>
  )
}
