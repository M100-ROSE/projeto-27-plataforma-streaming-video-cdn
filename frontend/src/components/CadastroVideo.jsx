import { useState } from 'react'
import { GENEROS_VIDEO } from '../api.js'

const INICIAL = {
  titulo: '',
  descricao: '',
  genero: 'Geral',
  manifest_url: '',
  thumbnail: '',
}

function validar(valores) {
  const erros = {}
  const titulo = valores.titulo.trim()
  const manifest = valores.manifest_url.trim()
  const thumb = valores.thumbnail.trim()

  if (titulo.length < 3) erros.titulo = 'Informe um título com pelo menos 3 caracteres.'
  else if (titulo.length > 80) erros.titulo = 'O título deve ter até 80 caracteres.'

  if (valores.descricao.trim().length > 400) {
    erros.descricao = 'A descrição deve ter até 400 caracteres.'
  }

  if (!manifest) {
    erros.manifest_url = 'Informe a URL do manifest (ex.: /streams/meu-video/master.m3u8).'
  } else if (!/^(https?:\/\/|\/|blob:|data:)/i.test(manifest)) {
    erros.manifest_url = 'Use uma URL http(s) ou um caminho começando com “/”.'
  }

  if (thumb && !/^(https?:\/\/|\/|data:)/i.test(thumb)) {
    erros.thumbnail = 'Use uma URL http(s), um caminho começando com “/” ou uma data URL.'
  }

  return erros
}

export default function CadastroVideo({ onCadastrar, onConcluir }) {
  const [valores, setValores] = useState(INICIAL)
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)

  function alterar(campo, valor) {
    setValores((v) => ({ ...v, [campo]: valor }))
    if (erros[campo]) {
      setErros((e) => {
        const copia = { ...e }
        delete copia[campo]
        return copia
      })
    }
    if (erroGeral) setErroGeral('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const encontrados = validar(valores)
    setErros(encontrados)
    setErroGeral('')
    if (Object.keys(encontrados).length > 0) return

    setEnviando(true)
    const payload = {
      titulo: valores.titulo.trim(),
      descricao: valores.descricao.trim(),
      genero: valores.genero,
      manifest_url: valores.manifest_url.trim(),
      thumbnail: valores.thumbnail.trim(),
    }
    try {
      const resultado = await onCadastrar(payload)
      setValores(INICIAL)
      if (resultado && resultado.video) {
        onConcluir(resultado.video, resultado.aviso || '')
      }
    } catch (err) {
      setErroGeral(err?.message || 'Não foi possível cadastrar o vídeo. Tente novamente.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="card" aria-labelledby="titulo-cadastro">
      <h2 id="titulo-cadastro">Cadastrar novo vídeo</h2>
      <p className="helper cadastro-intro">
        Informe os metadados e a URL do manifest de streaming. O vídeo entra no catálogo assim que
        for salvo.
      </p>

      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="v-titulo">Título</label>
          <input
            id="v-titulo"
            className="input"
            type="text"
            maxLength={80}
            placeholder="Ex.: Aurora Boreal em 4K"
            value={valores.titulo}
            onChange={(e) => alterar('titulo', e.target.value)}
            aria-invalid={Boolean(erros.titulo)}
            aria-describedby={erros.titulo ? 'v-titulo-erro' : 'v-titulo-ajuda'}
          />
          {erros.titulo ? (
            <span id="v-titulo-erro" className="erro-campo" role="alert">
              {erros.titulo}
            </span>
          ) : (
            <span id="v-titulo-ajuda" className="helper">
              {valores.titulo.length}/80 caracteres
            </span>
          )}
        </div>

        <div className="field">
          <label htmlFor="v-descricao">Descrição (opcional)</label>
          <textarea
            id="v-descricao"
            rows={3}
            maxLength={400}
            placeholder="Uma breve sinopse do vídeo"
            value={valores.descricao}
            onChange={(e) => alterar('descricao', e.target.value)}
            aria-invalid={Boolean(erros.descricao)}
            aria-describedby={erros.descricao ? 'v-descricao-erro' : 'v-descricao-ajuda'}
          />
          {erros.descricao ? (
            <span id="v-descricao-erro" className="erro-campo" role="alert">
              {erros.descricao}
            </span>
          ) : (
            <span id="v-descricao-ajuda" className="helper">
              {valores.descricao.length}/400 caracteres
            </span>
          )}
        </div>

        <div className="field">
          <label htmlFor="v-genero">Gênero</label>
          <select
            id="v-genero"
            value={valores.genero}
            onChange={(e) => alterar('genero', e.target.value)}
          >
            {GENEROS_VIDEO.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="v-manifest">URL do manifest</label>
          <input
            id="v-manifest"
            className="input"
            type="text"
            inputMode="url"
            autoComplete="off"
            placeholder="/streams/aurora/master.m3u8 ou https://cdn.exemplo.com/video/master.mpd"
            value={valores.manifest_url}
            onChange={(e) => alterar('manifest_url', e.target.value)}
            aria-invalid={Boolean(erros.manifest_url)}
            aria-describedby={erros.manifest_url ? 'v-manifest-erro' : 'v-manifest-ajuda'}
          />
          {erros.manifest_url ? (
            <span id="v-manifest-erro" className="erro-campo" role="alert">
              {erros.manifest_url}
            </span>
          ) : (
            <span id="v-manifest-ajuda" className="helper">
              Caminhos relativos são resolvidos contra a URL do backend.
            </span>
          )}
        </div>

        <div className="field">
          <label htmlFor="v-thumb">URL da miniatura (opcional)</label>
          <input
            id="v-thumb"
            className="input"
            type="text"
            inputMode="url"
            autoComplete="off"
            placeholder="/imagens/aurora.jpg ou https://cdn.exemplo.com/thumb.jpg"
            value={valores.thumbnail}
            onChange={(e) => alterar('thumbnail', e.target.value)}
            aria-invalid={Boolean(erros.thumbnail)}
            aria-describedby={erros.thumbnail ? 'v-thumb-erro' : 'v-thumb-ajuda'}
          />
          {erros.thumbnail ? (
            <span id="v-thumb-erro" className="erro-campo" role="alert">
              {erros.thumbnail}
            </span>
          ) : (
            <span id="v-thumb-ajuda" className="helper">
              Sem miniatura, geramos uma capa ilustrativa automaticamente.
            </span>
          )}
        </div>

        {erroGeral && (
          <p className="alert alert-danger" role="alert">
            {erroGeral}
          </p>
        )}

        <button type="submit" className="btn btn-primary btn-block" disabled={enviando}>
          {enviando ? 'Cadastrando vídeo…' : 'Cadastrar vídeo'}
        </button>
      </form>
    </section>
  )
}
