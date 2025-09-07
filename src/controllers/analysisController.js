const webScraper = require('../services/webScraper');
const agentOrchestrator = require('../services/agentOrchestrator');

/**
 * Controlador principal para análise de sites
 */
class AnalysisController {
  
  /**
   * Endpoint principal para análise de sites
   * POST /api/analyze
   * Body: { url: "https://example.com" }
   */
  static async analyzeWebsite(req, res) {
    const startTime = Date.now();
    
    try {
      // Validar entrada
      const { url } = req.body;
      
      if (!url) {
        return res.status(400).json({
          success: false,
          error: 'URL é obrigatória',
          message: 'Por favor, forneça uma URL válida no corpo da requisição'
        });
      }
      
      // Validar formato da URL
      if (!AnalysisController.isValidUrl(url)) {
        return res.status(400).json({
          success: false,
          error: 'URL inválida',
          message: 'Por favor, forneça uma URL válida (ex: https://example.com)'
        });
      }
      
      console.log(`[AnalysisController] Iniciando análise para: ${url}`);
      
      // 1. Extrair conteúdo do site
      console.log(`[AnalysisController] Extraindo conteúdo do site...`);
      const scrapingResult = await webScraper.scrapeWebsite(url);
      
      if (!scrapingResult.success) {
        return res.status(422).json({
          success: false,
          error: 'Erro ao acessar o site',
          message: scrapingResult.error,
          details: {
            url: url,
            timestamp: new Date().toISOString()
          }
        });
      }
      
      // 2. Executar análise com todos os agentes
      console.log(`[AnalysisController] Executando análise com agentes de IA...`);
      const analysisResult = await agentOrchestrator.runAllAgents(
        scrapingResult.content,
        scrapingResult.html,
        url
      );
      
      // 3. Calcular tempo de processamento
      const processingTime = Date.now() - startTime;
      
      // 4. Preparar resposta
      const response = {
        success: true,
        data: {
          url: url,
          timestamp: new Date().toISOString(),
          processingTimeMs: processingTime,
          
          // Informações do site
          siteInfo: {
            title: scrapingResult.title || 'Não encontrado',
            description: scrapingResult.description || 'Não encontrada',
            contentLength: scrapingResult.content.length,
            hasImages: scrapingResult.images.length > 0,
            imageCount: scrapingResult.images.length
          },
          
          // Resultados da análise
          analysis: {
            // Resumo executivo
            summary: AnalysisController.generateExecutiveSummary(analysisResult),
            
            // Resultados detalhados de cada agente
            bettingAnalysis: analysisResult.betting,
            illicitContentAnalysis: analysisResult.illicitContent,
            pornographyAnalysis: analysisResult.pornography,
            contactFormAnalysis: analysisResult.contactForm,
            priceComparisonAnalysis: analysisResult.priceComparison,
            
            // Pontuação de risco geral
            riskScore: AnalysisController.calculateRiskScore(analysisResult)
          }
        }
      };
      
      console.log(`[AnalysisController] Análise concluída em ${processingTime}ms`);
      
      res.json(response);
      
    } catch (error) {
      console.error('[AnalysisController] Erro na análise:', error);
      
      const processingTime = Date.now() - startTime;
      
      res.status(500).json({
        success: false,
        error: 'Erro interno do servidor',
        message: 'Ocorreu um erro durante a análise do site',
        details: {
          processingTimeMs: processingTime,
          timestamp: new Date().toISOString()
        }
      });
    }
  }
  
  /**
   * Endpoint para verificar status da API
   * GET /api/status
   */
  static async getStatus(req, res) {
    try {
      res.json({
        success: true,
        status: 'online',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        agents: [
          'BettingAgent',
          'IllicitContentAgent', 
          'PornographyAgent',
          'ContactFormAgent',
          'PriceComparisonAgent'
        ]
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Erro ao verificar status'
      });
    }
  }
  
  /**
   * Valida se uma string é uma URL válida
   */
  static isValidUrl(string) {
    try {
      const url = new URL(string);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (error) {
      return false;
    }
  }
  
  /**
   * Gera um resumo executivo dos resultados
   */
  static generateExecutiveSummary(analysisResult) {
    const issues = [];
    const positives = [];
    
    // Verificar cada análise
    if (analysisResult.betting && analysisResult.betting.isBettingSite) {
      issues.push(`Site de apostas detectado (${(analysisResult.betting.confidence * 100).toFixed(1)}% confiança)`);
    }
    
    if (analysisResult.illicitContent && analysisResult.illicitContent.hasIllicitContent) {
      issues.push(`Conteúdo ilícito detectado (${(analysisResult.illicitContent.confidence * 100).toFixed(1)}% confiança)`);
    }
    
    if (analysisResult.pornography && analysisResult.pornography.hasPornographicContent) {
      issues.push(`Conteúdo pornográfico detectado (${(analysisResult.pornography.confidence * 100).toFixed(1)}% confiança)`);
    }
    
    if (analysisResult.contactForm && analysisResult.contactForm.hasContactForm) {
      positives.push(`Formulário de contato encontrado (${(analysisResult.contactForm.confidence * 100).toFixed(1)}% confiança)`);
    }
    
    if (analysisResult.priceComparison && analysisResult.priceComparison.hasProducts) {
      positives.push(`${analysisResult.priceComparison.productsFound} produto(s) com preço encontrado(s)`);
    }
    
    // Gerar resumo
    let summary = '';
    
    if (issues.length === 0) {
      summary = 'Nenhum conteúdo problemático detectado. ';
    } else {
      summary = `⚠️ Problemas detectados: ${issues.join(', ')}. `;
    }
    
    if (positives.length > 0) {
      summary += `✅ Características positivas: ${positives.join(', ')}.`;
    }
    
    return summary.trim();
  }
  
  /**
   * Calcula uma pontuação de risco geral (0-100)
   */
  static calculateRiskScore(analysisResult) {
    let riskScore = 0;
    let maxScore = 0;
    
    // Apostas (peso: 25)
    if (analysisResult.betting) {
      maxScore += 25;
      if (analysisResult.betting.isBettingSite) {
        riskScore += 25 * analysisResult.betting.confidence;
      }
    }
    
    // Conteúdo ilícito (peso: 35 - mais grave)
    if (analysisResult.illicitContent) {
      maxScore += 35;
      if (analysisResult.illicitContent.hasIllicitContent) {
        riskScore += 35 * analysisResult.illicitContent.confidence;
      }
    }
    
    // Pornografia (peso: 25)
    if (analysisResult.pornography) {
      maxScore += 25;
      if (analysisResult.pornography.hasPornographicContent) {
        riskScore += 25 * analysisResult.pornography.confidence;
      }
    }
    
    // Formulário de contato reduz risco (peso: -10)
    if (analysisResult.contactForm && analysisResult.contactForm.hasContactForm) {
      riskScore -= 10 * analysisResult.contactForm.confidence;
    }
    
    // Produtos com preços reduz risco (peso: -5)
    if (analysisResult.priceComparison && analysisResult.priceComparison.hasProducts) {
      riskScore -= 5;
    }
    
    // Normalizar para 0-100
    const normalizedScore = maxScore > 0 ? Math.max(0, Math.min(100, (riskScore / maxScore) * 100)) : 0;
    
    let riskLevel = 'Baixo';
    if (normalizedScore > 70) {
      riskLevel = 'Muito Alto';
    } else if (normalizedScore > 50) {
      riskLevel = 'Alto';
    } else if (normalizedScore > 30) {
      riskLevel = 'Médio';
    }
    
    return {
      score: Math.round(normalizedScore),
      level: riskLevel,
      description: AnalysisController.getRiskDescription(normalizedScore)
    };
  }
  
  /**
   * Retorna descrição do nível de risco
   */
  static getRiskDescription(score) {
    if (score >= 70) {
      return 'Site apresenta alto risco com múltiplos indicadores problemáticos';
    } else if (score >= 50) {
      return 'Site apresenta risco moderado a alto com alguns indicadores problemáticos';
    } else if (score >= 30) {
      return 'Site apresenta risco baixo a moderado com poucos indicadores problemáticos';
    } else {
      return 'Site apresenta baixo risco sem indicadores problemáticos significativos';
    }
  }
}

module.exports = AnalysisController;

