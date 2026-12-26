package main

import "time"

// Video representa um vídeo cadastrado na plataforma.
type Video struct {
	ID              string    `json:"id"`
	Titulo          string    `json:"titulo"`
	Descricao       string    `json:"descricao"`
	Genero          string    `json:"genero"`
	DuracaoSeg      int       `json:"duracaoSeg"`
	Ano             int       `json:"ano"`
	QualidadeMaxima string    `json:"qualidadeMaxima"`
	Status          string    `json:"status"`
	Visualizacoes   int       `json:"visualizacoes"`
	ManifestURL     string    `json:"manifestUrl"`
	CriadoEm        time.Time `json:"criadoEm"`
	AtualizadoEm    time.Time `json:"atualizadoEm"`
}

// RequisicaoVideo é o corpo de POST /api/videos.
type RequisicaoVideo struct {
	Titulo          string `json:"titulo"`
	Descricao       string `json:"descricao"`
	Genero          string `json:"genero"`
	DuracaoSeg      int    `json:"duracaoSeg"`
	Ano             int    `json:"ano"`
	QualidadeMaxima string `json:"qualidadeMaxima"`
}

// QualidadeHLS descreve uma variante de qualidade do manifesto HLS mock.
type QualidadeHLS struct {
	Rotulo         string `json:"rotulo"`
	Resolucao      string `json:"resolucao"`
	Largura        int    `json:"largura"`
	Altura         int    `json:"altura"`
	BitrateKbps    int    `json:"bitrateKbps"`
	PlaylistURL    string `json:"playlistUrl"`
	TotalSegmentos int    `json:"totalSegmentos"`
}

// ManifestoHLS é a resposta de GET /api/videos/:id/manifest.
type ManifestoHLS struct {
	VideoID             string         `json:"videoId"`
	Titulo              string         `json:"titulo"`
	Tipo                string         `json:"tipo"`
	MasterPlaylistURL   string         `json:"masterPlaylistUrl"`
	MasterPlaylist      string         `json:"masterPlaylist"`
	Qualidades          []QualidadeHLS `json:"qualidades"`
	DuracaoSeg          int            `json:"duracaoSeg"`
	SegmentoDuracaoSeg  int            `json:"segmentoDuracaoSeg"`
	GeradoEm            time.Time      `json:"geradoEm"`
}

// NoCDN representa um ponto de presença (edge) mock da CDN.
type NoCDN struct {
	Regiao       string  `json:"regiao"`
	Codigo       string  `json:"codigo"`
	LatenciaMs   int     `json:"latenciaMs"`
	CacheHitRate float64 `json:"cacheHitRate"`
	Status       string  `json:"status"`
}

// CDNStatus é a resposta de GET /api/cdn/status.
type CDNStatus struct {
	Status             string    `json:"status"`
	Provedor           string    `json:"provedor"`
	CacheHitRateGlobal float64   `json:"cacheHitRateGlobal"`
	BandaMbps          float64   `json:"bandaMbps"`
	Requisicoes24h     int64     `json:"requisicoes24h"`
	TotalNos           int       `json:"totalNos"`
	Nos                []NoCDN   `json:"nos"`
	AtualizadoEm       time.Time `json:"atualizadoEm"`
}
