package main

import (
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

const segmentoDuracaoSeg = 6

type especificacaoQualidade struct {
	Rotulo      string
	Largura     int
	Altura      int
	BitrateKbps int
}

// Escada de qualidades simulada do manifesto HLS.
var escadaQualidade = []especificacaoQualidade{
	{Rotulo: "360p", Largura: 640, Altura: 360, BitrateKbps: 800},
	{Rotulo: "480p", Largura: 854, Altura: 480, BitrateKbps: 1400},
	{Rotulo: "720p", Largura: 1280, Altura: 720, BitrateKbps: 2800},
	{Rotulo: "1080p", Largura: 1920, Altura: 1080, BitrateKbps: 5000},
	{Rotulo: "1440p", Largura: 2560, Altura: 1440, BitrateKbps: 9000},
	{Rotulo: "2160p", Largura: 3840, Altura: 2160, BitrateKbps: 16000},
}

func responderErro(c *gin.Context, status int, mensagem string) {
	c.JSON(status, gin.H{"erro": mensagem})
}

func qualidadesAte(maxima string) []especificacaoQualidade {
	for indice, especificacao := range escadaQualidade {
		if especificacao.Rotulo == maxima {
			return escadaQualidade[:indice+1]
		}
	}
	return escadaQualidade[:4] // padrão: até 1080p
}

func gerarManifesto(video Video) ManifestoHLS {
	especificacoes := qualidadesAte(video.QualidadeMaxima)
	qualidades := make([]QualidadeHLS, 0, len(especificacoes))

	var master strings.Builder
	master.WriteString("#EXTM3U\n#EXT-X-VERSION:3\n")

	for _, especificacao := range especificacoes {
		playlistURL := fmt.Sprintf("https://cdn.mock.local/hls/%s/%s/index.m3u8", video.ID, especificacao.Rotulo)
		fmt.Fprintf(&master, "#EXT-X-STREAM-INF:BANDWIDTH=%d,RESOLUTION=%dx%d\n%s\n",
			especificacao.BitrateKbps*1000, especificacao.Largura, especificacao.Altura, playlistURL)

		totalSegmentos := (video.DuracaoSeg + segmentoDuracaoSeg - 1) / segmentoDuracaoSeg
		qualidades = append(qualidades, QualidadeHLS{
			Rotulo:         especificacao.Rotulo,
			Resolucao:      fmt.Sprintf("%dx%d", especificacao.Largura, especificacao.Altura),
			Largura:        especificacao.Largura,
			Altura:         especificacao.Altura,
			BitrateKbps:    especificacao.BitrateKbps,
			PlaylistURL:    playlistURL,
			TotalSegmentos: totalSegmentos,
		})
	}

	return ManifestoHLS{
		VideoID:            video.ID,
		Titulo:             video.Titulo,
		Tipo:               "hls",
		MasterPlaylistURL:  fmt.Sprintf("https://cdn.mock.local/hls/%s/master.m3u8", video.ID),
		MasterPlaylist:     master.String(),
		Qualidades:         qualidades,
		DuracaoSeg:         video.DuracaoSeg,
		SegmentoDuracaoSeg: segmentoDuracaoSeg,
		GeradoEm:           time.Now().UTC(),
	}
}

// healthHandler atende GET /api/health.
func healthHandler(loja *Loja) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"status":      "ok",
			"servico":     "plataforma-streaming-video-cdn",
			"versao":      "1.0.0",
			"totalVideos": loja.TotalVideos(),
			"timestamp":   time.Now().UTC(),
		})
	}
}

// listarVideosHandler atende GET /api/videos (?genero=&q=).
func listarVideosHandler(loja *Loja) gin.HandlerFunc {
	return func(c *gin.Context) {
		videos := loja.ListarVideos(c.Query("genero"), c.Query("q"))
		c.JSON(http.StatusOK, gin.H{
			"total":  len(videos),
			"videos": videos,
		})
	}
}

// obterVideoHandler atende GET /api/videos/:id.
func obterVideoHandler(loja *Loja) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")
		video, ok := loja.BuscarVideo(id)
		if !ok {
			responderErro(c, http.StatusNotFound, fmt.Sprintf("vídeo '%s' não encontrado", id))
			return
		}
		c.JSON(http.StatusOK, video)
	}
}

// manifestHandler atende GET /api/videos/:id/manifest (HLS mock).
func manifestHandler(loja *Loja) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")
		video, ok := loja.BuscarVideo(id)
		if !ok {
			responderErro(c, http.StatusNotFound, fmt.Sprintf("vídeo '%s' não encontrado", id))
			return
		}
		c.JSON(http.StatusOK, gerarManifesto(video))
	}
}

// cadastrarVideoHandler atende POST /api/videos.
func cadastrarVideoHandler(loja *Loja) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req RequisicaoVideo
		if err := c.ShouldBindJSON(&req); err != nil {
			responderErro(c, http.StatusBadRequest, "corpo da requisição inválido: envie JSON com os dados do vídeo")
			return
		}

		video, err := loja.CadastrarVideo(req)
		if err != nil {
			var validacao *ErroValidacao
			if errors.As(err, &validacao) {
				responderErro(c, http.StatusBadRequest, validacao.Mensagem)
				return
			}
			responderErro(c, http.StatusInternalServerError, "não foi possível salvar o vídeo")
			return
		}
		c.JSON(http.StatusCreated, video)
	}
}

// cdnStatusHandler atende GET /api/cdn/status com métricas mock.
func cdnStatusHandler() gin.HandlerFunc {
	nos := []NoCDN{
		{Regiao: "São Paulo", Codigo: "br-sp", LatenciaMs: 12, CacheHitRate: 97.4, Status: "operacional"},
		{Regiao: "Rio de Janeiro", Codigo: "br-rj", LatenciaMs: 18, CacheHitRate: 95.8, Status: "operacional"},
		{Regiao: "Ashburn", Codigo: "us-east", LatenciaMs: 121, CacheHitRate: 96.2, Status: "operacional"},
		{Regiao: "Frankfurt", Codigo: "eu-central", LatenciaMs: 132, CacheHitRate: 93.1, Status: "operacional"},
		{Regiao: "Cingapura", Codigo: "ap-southeast", LatenciaMs: 288, CacheHitRate: 91.7, Status: "degradado"},
	}
	return func(c *gin.Context) {
		c.JSON(http.StatusOK, CDNStatus{
			Status:             "operacional",
			Provedor:           "CDN Mock Edge",
			CacheHitRateGlobal: 95.3,
			BandaMbps:          8420.5,
			Requisicoes24h:     1284307,
			TotalNos:           len(nos),
			Nos:                nos,
			AtualizadoEm:       time.Now().UTC(),
		})
	}
}
