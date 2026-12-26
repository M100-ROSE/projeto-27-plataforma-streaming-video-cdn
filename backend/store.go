package main

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

// ErroValidacao indica dados de entrada inválidos (vira HTTP 400).
type ErroValidacao struct {
	Mensagem string
}

func (e *ErroValidacao) Error() string {
	return e.Mensagem
}

// Loja mantém o catálogo de vídeos em memória com persistência JSON.
type Loja struct {
	mu      sync.RWMutex
	caminho string
	videos  []Video
	porID   map[string]Video
}

// NovaLoja carrega o catálogo do arquivo JSON; se o arquivo não existir, usa o seed.
func NovaLoja(caminho string) *Loja {
	loja := &Loja{
		caminho: caminho,
		porID:   make(map[string]Video),
	}
	if !loja.carregar() {
		loja.videos = videosSeed()
	}
	loja.reindexar()
	return loja
}

func (l *Loja) reindexar() {
	l.porID = make(map[string]Video, len(l.videos))
	for _, video := range l.videos {
		l.porID[video.ID] = video
	}
}

func (l *Loja) carregar() bool {
	conteudo, err := os.ReadFile(l.caminho)
	if err != nil {
		return false
	}
	var videos []Video
	if err := json.Unmarshal(conteudo, &videos); err != nil || len(videos) == 0 {
		return false
	}
	l.videos = videos
	return true
}

// salvarLocked grava o catálogo no JSON. Deve ser chamado com l.mu travado.
func (l *Loja) salvarLocked() error {
	if dir := filepath.Dir(l.caminho); dir != "" && dir != "." {
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return err
		}
	}
	dados, err := json.MarshalIndent(l.videos, "", "  ")
	if err != nil {
		return err
	}
	temporario := l.caminho + ".tmp"
	if err := os.WriteFile(temporario, dados, 0o644); err != nil {
		return err
	}
	return os.Rename(temporario, l.caminho)
}

func videosSeed() []Video {
	ano := time.Now().Year()
	criado := time.Date(ano, 1, 15, 12, 0, 0, 0, time.UTC)
	return []Video{
		{
			ID: "video-001", Titulo: "Horizonte de Concreto",
			Descricao: "Documentário sobre arquitetura urbana e memória das cidades.",
			Genero:    "documentario", DuracaoSeg: 5400, Ano: 2024, QualidadeMaxima: "2160p",
			Status: "pronto", Visualizacoes: 18420, ManifestURL: "/api/videos/video-001/manifest",
			CriadoEm: criado, AtualizadoEm: criado,
		},
		{
			ID: "video-002", Titulo: "Curta: Maré",
			Descricao: "Curta-metragem sobre uma pescadora e o mar que muda todo dia.",
			Genero:    "curta", DuracaoSeg: 900, Ano: 2025, QualidadeMaxima: "1080p",
			Status: "pronto", Visualizacoes: 7310, ManifestURL: "/api/videos/video-002/manifest",
			CriadoEm: criado, AtualizadoEm: criado,
		},
		{
			ID: "video-003", Titulo: "Aula Aberta: Go para Iniciantes",
			Descricao: "Introdução prática a APIs e concorrência em Go.",
			Genero:    "educacao", DuracaoSeg: 3600, Ano: 2024, QualidadeMaxima: "1080p",
			Status: "pronto", Visualizacoes: 25980, ManifestURL: "/api/videos/video-003/manifest",
			CriadoEm: criado, AtualizadoEm: criado,
		},
		{
			ID: "video-004", Titulo: "Noite na Serra",
			Descricao: "Registro de viagem em tempo real por trilhas noturnas.",
			Genero:    "viagem", DuracaoSeg: 1500, Ano: 2023, QualidadeMaxima: "1440p",
			Status: "pronto", Visualizacoes: 4980, ManifestURL: "/api/videos/video-004/manifest",
			CriadoEm: criado, AtualizadoEm: criado,
		},
	}
}

// ListarVideos retorna o catálogo, filtrando por gênero e busca textual (opcionais).
func (l *Loja) ListarVideos(genero, busca string) []Video {
	l.mu.RLock()
	defer l.mu.RUnlock()

	genero = strings.ToLower(strings.TrimSpace(genero))
	busca = strings.ToLower(strings.TrimSpace(busca))

	resultado := make([]Video, 0, len(l.videos))
	for _, video := range l.videos {
		if genero != "" && strings.ToLower(video.Genero) != genero {
			continue
		}
		if busca != "" {
			alvo := strings.ToLower(video.Titulo + " " + video.Descricao + " " + video.Genero)
			if !strings.Contains(alvo, busca) {
				continue
			}
		}
		resultado = append(resultado, video)
	}
	return resultado
}

// BuscarVideo procura um vídeo pelo ID.
func (l *Loja) BuscarVideo(id string) (Video, bool) {
	l.mu.RLock()
	defer l.mu.RUnlock()
	video, ok := l.porID[id]
	return video, ok
}

// TotalVideos informa quantos vídeos existem no catálogo.
func (l *Loja) TotalVideos() int {
	l.mu.RLock()
	defer l.mu.RUnlock()
	return len(l.videos)
}

// CadastrarVideo valida, cria e persiste um novo vídeo.
func (l *Loja) CadastrarVideo(req RequisicaoVideo) (Video, error) {
	dados, err := validarRequisicaoVideo(req)
	if err != nil {
		return Video{}, err
	}

	agora := time.Now().UTC()
	id := novoID("vid")
	video := Video{
		ID:              id,
		Titulo:          dados.titulo,
		Descricao:       dados.descricao,
		Genero:          dados.genero,
		DuracaoSeg:      dados.duracaoSeg,
		Ano:             dados.ano,
		QualidadeMaxima: dados.qualidadeMaxima,
		Status:          "pronto",
		Visualizacoes:   0,
		ManifestURL:     "/api/videos/" + id + "/manifest",
		CriadoEm:        agora,
		AtualizadoEm:    agora,
	}

	l.mu.Lock()
	defer l.mu.Unlock()
	l.videos = append(l.videos, video)
	l.porID[video.ID] = video
	if err := l.salvarLocked(); err != nil {
		l.videos = l.videos[:len(l.videos)-1]
		delete(l.porID, video.ID)
		return Video{}, fmt.Errorf("falha ao persistir vídeo: %w", err)
	}
	return video, nil
}

type dadosVideo struct {
	titulo          string
	descricao       string
	genero          string
	duracaoSeg      int
	ano             int
	qualidadeMaxima string
}

var qualidadesPermitidas = []string{"480p", "720p", "1080p", "1440p", "2160p"}

func normalizarQualidade(valor string) (string, bool) {
	switch strings.ToLower(strings.TrimSpace(valor)) {
	case "480p":
		return "480p", true
	case "720p", "hd":
		return "720p", true
	case "1080p", "fullhd", "fhd":
		return "1080p", true
	case "1440p", "2k", "qhd":
		return "1440p", true
	case "2160p", "4k", "uhd":
		return "2160p", true
	default:
		return "", false
	}
}

func validarRequisicaoVideo(req RequisicaoVideo) (dadosVideo, error) {
	var dados dadosVideo

	dados.titulo = strings.Join(strings.Fields(req.Titulo), " ")
	if dados.titulo == "" {
		return dados, &ErroValidacao{Mensagem: "titulo é obrigatório"}
	}
	if len([]rune(dados.titulo)) > 120 {
		return dados, &ErroValidacao{Mensagem: "titulo deve ter no máximo 120 caracteres"}
	}

	dados.descricao = strings.TrimSpace(req.Descricao)
	if len([]rune(dados.descricao)) > 500 {
		return dados, &ErroValidacao{Mensagem: "descricao deve ter no máximo 500 caracteres"}
	}

	dados.genero = strings.ToLower(strings.TrimSpace(req.Genero))
	if dados.genero == "" {
		dados.genero = "geral"
	}
	if len([]rune(dados.genero)) > 40 {
		return dados, &ErroValidacao{Mensagem: "genero deve ter no máximo 40 caracteres"}
	}

	if req.DuracaoSeg <= 0 || req.DuracaoSeg > 43200 {
		return dados, &ErroValidacao{Mensagem: "duracaoSeg deve ser um inteiro entre 1 e 43200 segundos"}
	}
	dados.duracaoSeg = req.DuracaoSeg

	anoAtual := time.Now().Year()
	dados.ano = req.Ano
	if dados.ano == 0 {
		dados.ano = anoAtual
	}
	if dados.ano < 1900 || dados.ano > anoAtual+1 {
		return dados, &ErroValidacao{Mensagem: fmt.Sprintf("ano deve estar entre 1900 e %d", anoAtual+1)}
	}

	qualidade := "1080p"
	if strings.TrimSpace(req.QualidadeMaxima) != "" {
		normalizada, ok := normalizarQualidade(req.QualidadeMaxima)
		if !ok {
			return dados, &ErroValidacao{Mensagem: "qualidadeMaxima inválida. Valores aceitos: " + strings.Join(qualidadesPermitidas, ", ")}
		}
		qualidade = normalizada
	}
	dados.qualidadeMaxima = qualidade

	return dados, nil
}

func novoID(prefixo string) string {
	bytes := make([]byte, 6)
	if _, err := rand.Read(bytes); err != nil {
		return fmt.Sprintf("%s-%d", prefixo, time.Now().UnixNano())
	}
	return prefixo + "-" + hex.EncodeToString(bytes)
}
