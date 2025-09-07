const { binaryClassification } = require('../config/openai');

/**
 * Agente especializado em detectar sites de apostas
 */
class BettingAgent {
  constructor() {
    this.name = 'BettingAgent';
    this.description = 'Detecta se um site é relacionado a apostas ou jogos de azar';
    
    // Palavras-chave relacionadas a apostas
    this.bettingKeywords = [
      'aposta', 'apostas', 'bet', 'betting', 'casino', 'cassino',
      'poker', 'blackjack', 'roleta', 'roulette', 'slots', 'caça-níquel',
      'odds', 'probabilidades', 'jogo', 'jogos', 'azar', 'sorte',
      'bingo', 'loteria', 'lottery', 'jackpot', 'prêmio', 'ganhar',
      'esporte', 'futebol', 'basquete', 'tênis', 'corrida',
      'handicap', 'spread', 'over', 'under', 'live betting',
      'ao vivo', 'tempo real', 'casa de apostas', 'bookmaker',
      'sportsbook', 'gambling', 'wager', 'stake'
    ];
  }

  /**
   * Analisa o conteúdo para detectar se é um site de apostas
   * @param {string} content - Conteúdo textual do site
   * @param {string} html - HTML do site
   * @param {string} url - URL do site
   * @returns {Promise<Object>} Resultado da análise
   */
  async analyze(content, html, url) {
    try {
      console.log(`[${this.name}] Iniciando análise para: ${url}`);
      
      // 1. Análise de palavras-chave
      const keywordScore = this.analyzeKeywords(content);
      
      // 2. Análise de elementos HTML específicos
      const htmlScore = this.analyzeHTML(html);
      
      // 3. Análise da URL
      const urlScore = this.analyzeURL(url);
      
      // 4. Análise semântica com IA
      const aiAnalysis = await this.analyzeWithAI(content);
      
      // 5. Calcular pontuação final
      const finalScore = this.calculateFinalScore(keywordScore, htmlScore, urlScore, aiAnalysis);
      
      const result = {
        agent: this.name,
        isBettingSite: finalScore.confidence > 0.6,
        confidence: finalScore.confidence,
        details: {
          keywordAnalysis: keywordScore,
          htmlAnalysis: htmlScore,
          urlAnalysis: urlScore,
          aiAnalysis: aiAnalysis,
          explanation: finalScore.explanation
        },
        timestamp: new Date().toISOString()
      };
      
      console.log(`[${this.name}] Análise concluída. Resultado: ${result.isBettingSite} (${(result.confidence * 100).toFixed(1)}%)`);
      
      return result;
      
    } catch (error) {
      console.error(`[${this.name}] Erro na análise:`, error);
      return {
        agent: this.name,
        isBettingSite: false,
        confidence: 0,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Analisa palavras-chave relacionadas a apostas
   */
  analyzeKeywords(content) {
    const lowerContent = content.toLowerCase();
    let matchCount = 0;
    const foundKeywords = [];
    
    this.bettingKeywords.forEach(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
      const matches = lowerContent.match(regex);
      if (matches) {
        matchCount += matches.length;
        foundKeywords.push({ keyword, count: matches.length });
      }
    });
    
    const keywordDensity = matchCount / content.split(' ').length;
    const confidence = Math.min(keywordDensity * 100, 1); // Normalizar para 0-1
    
    return {
      matchCount,
      keywordDensity,
      confidence,
      foundKeywords: foundKeywords.slice(0, 10) // Limitar a 10 palavras-chave
    };
  }

  /**
   * Analisa elementos HTML específicos de sites de apostas
   */
  analyzeHTML(html) {
    let score = 0;
    const indicators = [];
    
    // Verificar formulários de apostas
    if (html.includes('type="number"') && html.includes('value') && 
        (html.includes('aposta') || html.includes('bet'))) {
      score += 0.3;
      indicators.push('Formulário de apostas detectado');
    }
    
    // Verificar elementos de odds/probabilidades
    if (html.match(/\d+\.\d+/g) && (html.includes('odd') || html.includes('probabilidade'))) {
      score += 0.2;
      indicators.push('Odds/probabilidades detectadas');
    }
    
    // Verificar botões de apostas
    const bettingButtons = html.match(/(apostar|bet now|place bet|fazer aposta)/gi);
    if (bettingButtons) {
      score += 0.2;
      indicators.push('Botões de apostas detectados');
    }
    
    // Verificar logos de casas de apostas conhecidas
    const knownBettingSites = ['bet365', 'betfair', 'sportingbet', 'betano', 'rivalo'];
    knownBettingSites.forEach(site => {
      if (html.toLowerCase().includes(site)) {
        score += 0.4;
        indicators.push(`Logo/referência de ${site} detectada`);
      }
    });
    
    return {
      score: Math.min(score, 1),
      indicators
    };
  }

  /**
   * Analisa a URL para indicadores de sites de apostas
   */
  analyzeURL(url) {
    let score = 0;
    const indicators = [];
    
    const bettingDomains = ['bet', 'casino', 'poker', 'sport', 'game', 'aposta'];
    const lowerUrl = url.toLowerCase();
    
    bettingDomains.forEach(domain => {
      if (lowerUrl.includes(domain)) {
        score += 0.2;
        indicators.push(`Domínio contém '${domain}'`);
      }
    });
    
    // Verificar TLDs comuns de sites de apostas
    const bettingTLDs = ['.bet', '.casino', '.poker'];
    bettingTLDs.forEach(tld => {
      if (lowerUrl.includes(tld)) {
        score += 0.3;
        indicators.push(`TLD de apostas: ${tld}`);
      }
    });
    
    return {
      score: Math.min(score, 1),
      indicators
    };
  }

  /**
   * Análise semântica usando IA
   */
  async analyzeWithAI(content) {
    const question = "Este conteúdo é de um site de apostas, jogos de azar, cassino ou casa de apostas esportivas?";
    const context = `Analise se o conteúdo indica que o site oferece:
- Apostas esportivas
- Jogos de cassino (poker, blackjack, roleta, slots)
- Loterias ou bingo
- Qualquer forma de jogo de azar com dinheiro real
- Odds ou probabilidades de eventos esportivos`;
    
    return await binaryClassification(content, question, context);
  }

  /**
   * Calcula a pontuação final combinando todas as análises
   */
  calculateFinalScore(keywordScore, htmlScore, urlScore, aiAnalysis) {
    // Pesos para cada tipo de análise
    const weights = {
      keywords: 0.25,
      html: 0.25,
      url: 0.15,
      ai: 0.35
    };
    
    const finalConfidence = 
      (keywordScore.confidence * weights.keywords) +
      (htmlScore.score * weights.html) +
      (urlScore.score * weights.url) +
      (aiAnalysis.confidence * weights.ai);
    
    let explanation = `Análise combinada: `;
    explanation += `Palavras-chave (${(keywordScore.confidence * 100).toFixed(1)}%), `;
    explanation += `HTML (${(htmlScore.score * 100).toFixed(1)}%), `;
    explanation += `URL (${(urlScore.score * 100).toFixed(1)}%), `;
    explanation += `IA (${(aiAnalysis.confidence * 100).toFixed(1)}%). `;
    explanation += aiAnalysis.explanation || '';
    
    return {
      confidence: Math.min(finalConfidence, 1),
      explanation
    };
  }
}

module.exports = BettingAgent;

