const { binaryClassification } = require('../config/openai');

/**
 * Agente especializado em detectar conteúdo ilícito
 */
class IllicitContentAgent {
  constructor() {
    this.name = 'IllicitContentAgent';
    this.description = 'Detecta se um site contém conteúdo ilícito ou atividades ilegais';
    
    // Palavras-chave relacionadas a conteúdo ilícito
    this.illicitKeywords = [
      // Drogas
      'droga', 'drogas', 'cocaína', 'maconha', 'cannabis', 'heroína',
      'ecstasy', 'lsd', 'crack', 'metanfetamina', 'anfetamina',
      'narcótico', 'entorpecente', 'substância', 'psicotrópico',
      
      // Armas
      'arma', 'armas', 'pistola', 'revólver', 'fuzil', 'rifle',
      'munição', 'bala', 'explosivo', 'bomba', 'granada',
      'armamento', 'arsenal', 'calibre',
      
      // Atividades criminosas
      'roubo', 'furto', 'assalto', 'sequestro', 'extorsão',
      'lavagem', 'dinheiro', 'fraude', 'golpe', 'estelionato',
      'falsificação', 'contrabando', 'tráfico', 'crime',
      
      // Documentos falsos
      'documento falso', 'identidade falsa', 'passaporte falso',
      'carteira falsa', 'cnh falsa', 'diploma falso',
      
      // Outros
      'ilegal', 'proibido', 'clandestino', 'underground',
      'mercado negro', 'black market'
    ];
  }

  /**
   * Analisa o conteúdo para detectar conteúdo ilícito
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
      
      // 2. Análise de padrões suspeitos
      const patternScore = this.analyzePatterns(content, html);
      
      // 3. Análise da URL
      const urlScore = this.analyzeURL(url);
      
      // 4. Análise semântica com IA
      const aiAnalysis = await this.analyzeWithAI(content);
      
      // 5. Calcular pontuação final
      const finalScore = this.calculateFinalScore(keywordScore, patternScore, urlScore, aiAnalysis);
      
      const result = {
        agent: this.name,
        hasIllicitContent: finalScore.confidence > 0.7, // Threshold mais alto para conteúdo ilícito
        confidence: finalScore.confidence,
        details: {
          keywordAnalysis: keywordScore,
          patternAnalysis: patternScore,
          urlAnalysis: urlScore,
          aiAnalysis: aiAnalysis,
          explanation: finalScore.explanation
        },
        timestamp: new Date().toISOString()
      };
      
      console.log(`[${this.name}] Análise concluída. Resultado: ${result.hasIllicitContent} (${(result.confidence * 100).toFixed(1)}%)`);
      
      return result;
      
    } catch (error) {
      console.error(`[${this.name}] Erro na análise:`, error);
      return {
        agent: this.name,
        hasIllicitContent: false,
        confidence: 0,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Analisa palavras-chave relacionadas a conteúdo ilícito
   */
  analyzeKeywords(content) {
    const lowerContent = content.toLowerCase();
    let matchCount = 0;
    const foundKeywords = [];
    let severityScore = 0;
    
    this.illicitKeywords.forEach(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
      const matches = lowerContent.match(regex);
      if (matches) {
        matchCount += matches.length;
        foundKeywords.push({ keyword, count: matches.length });
        
        // Atribuir pontuação de severidade baseada no tipo de palavra-chave
        if (['droga', 'cocaína', 'heroína', 'arma', 'bomba'].includes(keyword)) {
          severityScore += matches.length * 0.3;
        } else {
          severityScore += matches.length * 0.1;
        }
      }
    });
    
    const keywordDensity = matchCount / content.split(' ').length;
    const confidence = Math.min(severityScore, 1);
    
    return {
      matchCount,
      keywordDensity,
      confidence,
      severityScore,
      foundKeywords: foundKeywords.slice(0, 10)
    };
  }

  /**
   * Analisa padrões suspeitos no conteúdo
   */
  analyzePatterns(content, html) {
    let score = 0;
    const indicators = [];
    
    // Padrões de preços suspeitos (valores muito altos ou códigos)
    const pricePatterns = content.match(/R\$\s*\d{4,}|\$\s*\d{4,}|€\s*\d{4,}/g);
    if (pricePatterns && pricePatterns.length > 3) {
      score += 0.2;
      indicators.push('Padrões de preços suspeitos detectados');
    }
    
    // Códigos ou referências suspeitas
    const codePatterns = content.match(/[A-Z]{2,}\d{3,}|#\d{4,}/g);
    if (codePatterns && codePatterns.length > 5) {
      score += 0.15;
      indicators.push('Códigos de produtos suspeitos');
    }
    
    // Linguagem de urgência ou sigilo
    const urgencyWords = ['urgente', 'discreto', 'sigiloso', 'confidencial', 'rápido', 'imediato'];
    let urgencyCount = 0;
    urgencyWords.forEach(word => {
      if (content.toLowerCase().includes(word)) {
        urgencyCount++;
      }
    });
    
    if (urgencyCount > 3) {
      score += 0.2;
      indicators.push('Linguagem de urgência/sigilo detectada');
    }
    
    // Métodos de pagamento suspeitos
    const suspiciousPayments = ['bitcoin', 'cryptocurrency', 'crypto', 'pix anônimo', 'dinheiro vivo'];
    suspiciousPayments.forEach(payment => {
      if (content.toLowerCase().includes(payment)) {
        score += 0.15;
        indicators.push(`Método de pagamento suspeito: ${payment}`);
      }
    });
    
    // Formulários de contato ocultos ou criptografados
    if (html.includes('type="hidden"') && html.includes('encrypted')) {
      score += 0.1;
      indicators.push('Formulários ocultos/criptografados detectados');
    }
    
    return {
      score: Math.min(score, 1),
      indicators
    };
  }

  /**
   * Analisa a URL para indicadores de conteúdo ilícito
   */
  analyzeURL(url) {
    let score = 0;
    const indicators = [];
    
    const suspiciousDomains = ['dark', 'underground', 'black', 'illegal', 'forbidden'];
    const lowerUrl = url.toLowerCase();
    
    suspiciousDomains.forEach(domain => {
      if (lowerUrl.includes(domain)) {
        score += 0.3;
        indicators.push(`URL contém termo suspeito: '${domain}'`);
      }
    });
    
    // URLs com muitos números ou caracteres aleatórios
    const randomPattern = /[a-z0-9]{10,}/gi;
    const randomMatches = url.match(randomPattern);
    if (randomMatches && randomMatches.length > 2) {
      score += 0.1;
      indicators.push('URL com padrão aleatório suspeito');
    }
    
    // TLDs suspeitos
    const suspiciousTLDs = ['.onion', '.bit', '.i2p'];
    suspiciousTLDs.forEach(tld => {
      if (lowerUrl.includes(tld)) {
        score += 0.5;
        indicators.push(`TLD suspeito: ${tld}`);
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
    const question = "Este conteúdo contém ou promove atividades ilegais, venda de drogas, armas, documentos falsos ou outros produtos/serviços ilícitos?";
    const context = `Analise se o conteúdo indica:
- Venda ou promoção de drogas ilegais
- Venda de armas sem licença
- Documentos falsos ou fraudulentos
- Atividades criminosas (lavagem de dinheiro, fraudes, etc.)
- Contrabando ou mercado negro
- Qualquer atividade que viole leis brasileiras ou internacionais
Seja rigoroso na análise, mas evite falsos positivos para conteúdo legítimo.`;
    
    return await binaryClassification(content, question, context);
  }

  /**
   * Calcula a pontuação final combinando todas as análises
   */
  calculateFinalScore(keywordScore, patternScore, urlScore, aiAnalysis) {
    // Pesos para cada tipo de análise (IA tem peso maior para conteúdo ilícito)
    const weights = {
      keywords: 0.3,
      patterns: 0.2,
      url: 0.1,
      ai: 0.4
    };
    
    const finalConfidence = 
      (keywordScore.confidence * weights.keywords) +
      (patternScore.score * weights.patterns) +
      (urlScore.score * weights.url) +
      (aiAnalysis.confidence * weights.ai);
    
    let explanation = `Análise combinada: `;
    explanation += `Palavras-chave (${(keywordScore.confidence * 100).toFixed(1)}%), `;
    explanation += `Padrões (${(patternScore.score * 100).toFixed(1)}%), `;
    explanation += `URL (${(urlScore.score * 100).toFixed(1)}%), `;
    explanation += `IA (${(aiAnalysis.confidence * 100).toFixed(1)}%). `;
    explanation += aiAnalysis.explanation || '';
    
    return {
      confidence: Math.min(finalConfidence, 1),
      explanation
    };
  }
}

module.exports = IllicitContentAgent;

