package main

import (
	"log"
	"net/http"
	"os"

	"github.com/gin-gonic/gin"
)

func obterEnv(chave, padrao string) string {
	if valor := os.Getenv(chave); valor != "" {
		return valor
	}
	return padrao
}

// corsMiddleware libera o acesso do frontend em desenvolvimento.
func corsMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", "*")
		c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Content-Type, Authorization")
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}

func main() {
	porta := obterEnv("PORT", "8080")
	arquivoDados := obterEnv("DATA_FILE", "dados/videos.json")

	loja := NovaLoja(arquivoDados)

	router := gin.Default()
	router.Use(corsMiddleware())

	api := router.Group("/api")
	{
		api.GET("/health", healthHandler(loja))
		api.GET("/videos", listarVideosHandler(loja))
		api.POST("/videos", cadastrarVideoHandler(loja))
		api.GET("/videos/:id", obterVideoHandler(loja))
		api.GET("/videos/:id/manifest", manifestHandler(loja))
		api.GET("/cdn/status", cdnStatusHandler())
	}

	router.NoRoute(func(c *gin.Context) {
		c.JSON(http.StatusNotFound, gin.H{"erro": "rota não encontrada"})
	})

	log.Printf("streaming-video-cdn backend ouvindo em http://0.0.0.0:%s (dados: %s)", porta, arquivoDados)
	if err := router.Run("0.0.0.0:" + porta); err != nil {
		log.Fatalf("falha ao iniciar servidor: %v", err)
	}
}
