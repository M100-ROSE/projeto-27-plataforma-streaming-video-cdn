import { useEffect, useRef, useState } from 'react'
import { resolverUrl } from '../api.js'

// Player de vídeo: usa o elemento <video> com a URL do manifest cadastrada.
// Se a fonte não carregar (ex.: manifest de demonstração ou HLS sem suporte),
// exibe um estado de erro com a URL tentada e opção de tentar novamente.
export default function PlayerVideo({ video }) {
  const [erro, setErro] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [tentativa, setTentativa] = useState(0)
  const videoRef = useRef(null)

  const src = resolverUrl(video.manifestUrl)
  const poster = resolverUrl(video.thumbnail)

  useEffect(() => {
    setErro(false)
    setCarregando(Boolean(src))
    setTentativa(0)
  }, [video.id, src])

  function tentarNovamente() {
    setErro(false)
    setCarregando(true)
    setTentativa((t) => t + 1)
  }

  if (!src) {
    return (
      <div className="player-frame player-sem-fonte" role="status">
        <strong>Manifest não informado</strong>
        <p>Este vídeo ainda não tem uma URL de manifest cadastrada.</p>
      </div>
    )
  }

  return (
    <div className="player-frame">
      {erro ? (
        <div className="player-erro" role="alert">
          <span className="player-erro-icone" aria-hidden="true">
            ⚠
          </span>
          <strong>Não foi possível carregar o manifest deste vídeo</strong>
          <p>
            O player tentou abrir <code>{src}</code>, mas a fonte não respondeu ou o formato não é
            suportado diretamente pelo navegador.
          </p>
          <button type="button" className="btn btn-primary" onClick={tentarNovamente}>
            Tentar novamente
          </button>
        </div>
      ) : (
        <>
          <video
            key={tentativa}
            ref={videoRef}
            className="player-video"
            src={src}
            poster={poster || undefined}
            controls
            playsInline
            preload="metadata"
            aria-label={`Player do vídeo ${video.titulo}`}
            onLoadedData={() => setCarregando(false)}
            onCanPlay={() => setCarregando(false)}
            onError={() => {
              setErro(true)
              setCarregando(false)
            }}
          >
            Seu navegador não suporta a reprodução de vídeo em HTML5.
          </video>
          {carregando && (
            <div className="player-loading" role="status">
              <span className="spinner" aria-hidden="true" />
              Carregando vídeo…
            </div>
          )}
        </>
      )}
    </div>
  )
}
