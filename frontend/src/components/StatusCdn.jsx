const ROTULOS_NIVEL = {
  online: 'Online',
  degradado: 'Degradado',
  offline: 'Offline',
}

function formatarPercentual(valor) {
  if (valor === null || valor === undefined || valor === '') return '—'
  if (typeof valor === 'number') {
    const p = valor <= 1 ? valor * 100 : valor
    return `${p.toFixed(1).replace('.', ',')}%`
  }
  const texto = String(valor).trim()
  if (texto.includes('%')) return texto
  const n = Number(texto.replace(',', '.'))
  if (Number.isFinite(n)) {
    const p = n <= 1 ? n * 100 : n
    return `${p.toFixed(1).replace('.', ',')}%`
  }
  return texto
}

function formatarNumero(valor) {
  if (valor === null || valor === undefined || valor === '') return '—'
  if (typeof valor === 'number') return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(valor)
  return String(valor)
}

export default function StatusCdn({ cdn, carregando, erro = '', usandoMock = false, onAtualizar }) {
  const nivel = cdn?.nivel || 'offline'
  const metricas = cdn?.metricas || {}
  const regioes = cdn?.regioes || []

  return (
    <section className={`card cdn-card cdn-nivel-${nivel}`} aria-labelledby="titulo-cdn">
      <div className="cdn-head">
        <div className="cdn-titulo">
          <span className={`dot dot-${nivel}`} aria-hidden="true" />
          <div>
            <h2 id="titulo-cdn">Status da CDN</h2>
            <p className="helper">
              {usandoMock
                ? `Dados de demonstração${erro ? ` — API indisponível (${erro})` : ''}`
                : 'Monitoramento da rede de entrega de conteúdo'}
            </p>
          </div>
        </div>
        <div className="cdn-head-acoes">
          <span className={`cdn-badge cdn-badge-${nivel}`} role="status" aria-live="polite">
            {ROTULOS_NIVEL[nivel] || cdn?.textoStatus || 'Desconhecido'}
            {cdn?.textoStatus && cdn?.textoStatus.toLowerCase() !== nivel
              ? ` · ${cdn.textoStatus}`
              : ''}
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onAtualizar}
            disabled={carregando}
          >
            {carregando ? 'Atualizando…' : 'Atualizar'}
          </button>
        </div>
      </div>

      {carregando && !cdn ? (
        <div className="cdn-skeleton" role="status" aria-label="Carregando status da CDN">
          <div className="skeleton sk-metrica" />
          <div className="skeleton sk-metrica" />
          <div className="skeleton sk-metrica" />
          <div className="skeleton sk-metrica" />
        </div>
      ) : (
        <>
          <dl className="cdn-metricas">
            <div className="metrica">
              <dt>Uptime</dt>
              <dd>{formatarPercentual(metricas.uptime)}</dd>
            </div>
            <div className="metrica">
              <dt>Latência média</dt>
              <dd>{metricas.latenciaMedia === null || metricas.latenciaMedia === undefined ? '—' : `${formatarNumero(metricas.latenciaMedia)} ms`}</dd>
            </div>
            <div className="metrica">
              <dt>Cache hit</dt>
              <dd>{formatarPercentual(metricas.cacheHit)}</dd>
            </div>
            <div className="metrica">
              <dt>Banda</dt>
              <dd>{metricas.banda === null || metricas.banda === undefined ? '—' : `${formatarNumero(metricas.banda)} Mbps`}</dd>
            </div>
          </dl>

          {regioes.length > 0 ? (
            <ul className="cdn-regioes" aria-label="Regiões da CDN">
              {regioes.map((r) => (
                <li key={r.id} className="regiao">
                  <span className={`dot dot-${r.nivel}`} aria-hidden="true" />
                  <span className="regiao-nome">{r.nome}</span>
                  <span className="regiao-dados helper">
                    {r.latencia !== null && r.latencia !== undefined ? `${r.latencia} ms` : ''}
                    {r.carga !== null && r.carga !== undefined
                      ? `${r.latencia !== null && r.latencia !== undefined ? ' · ' : ''}carga ${r.carga}%`
                      : ''}
                    {r.nivel !== 'online' ? ` · ${r.textoStatus}` : ''}
                  </span>
                  <span className="sr-only">Status: {ROTULOS_NIVEL[r.nivel] || r.textoStatus}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="helper cdn-sem-regioes">Nenhuma região reportada pela CDN.</p>
          )}
        </>
      )}
    </section>
  )
}
