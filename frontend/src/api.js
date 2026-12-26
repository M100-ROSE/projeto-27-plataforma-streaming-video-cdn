export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

async function request(path, { method = 'GET', body, timeout = 12000 } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })
    const text = await res.text()
    let data = null
    try {
      data = text ? JSON.parse(text) : null
    } catch {
      data = null
    }
    if (!res.ok) {
      const message = (data && (data.erro || data.message || data.error)) || `Erro ${res.status}`
      throw new Error(message)
    }
    return data
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('Tempo esgotado ao falar com o servidor.')
    if (err instanceof TypeError) throw new Error('Não foi possível conectar à API.')
    throw err
  } finally {
    clearTimeout(timer)
  }
}

export const api = {
  listarVideos: () => request('/api/videos'),
  // Contrato assumido: POST /api/videos { titulo, descricao, genero, manifest_url, thumbnail }
  criarVideo: (payload) => request('/api/videos', { method: 'POST', body: payload }),
  statusCdn: () => request('/api/cdn/status'),
}

// Converte caminhos relativos retornados pela API em URLs absolutas do backend.
export function resolverUrl(url) {
  if (!url || typeof url !== 'string') return ''
  const u = url.trim()
  if (!u) return ''
  if (/^(https?:|blob:|data:)/i.test(u)) return u
  return `${API_URL}${u.startsWith('/') ? '' : '/'}${u}`
}

export function formatarTempo(seg) {
  const s = Math.max(0, Math.floor(Number(seg) || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
  }
  return `${m}:${String(r).padStart(2, '0')}`
}

export const GENEROS_VIDEO = [
  'Geral',
  'Documentário',
  'Curta',
  'Música',
  'Série',
  'Bastidores',
  'Animação',
]
