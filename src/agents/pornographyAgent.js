const { binaryClassification } = require("../config/openai");
const SightengineService = require("../services/sightengineService");

/**
 * Agente especializado em detectar conteúdo pornográfico ou adulto
 */
class PornographyAgent {
  constructor() {
    this.name = 'PornographyAgent';
    this.description = 'Detecta se um site contém conteúdo pornográfico ou sexualmente explícito';
    
    // Palavras-chave relacionadas a conteúdo adulto (censuradas para análise)
    this.adultKeywords = [
      // Termos gerais
      'adulto', 'adult', 'xxx', 'sex', 'sexy', 'nude', 'naked',
      'porn', 'porno', 'pornografia', 'erótico', 'erotic',
      
      // Categorias
      'webcam', 'cam', 'live', 'chat', 'escort', 'acompanhante',
      'massagem', 'sensual', 'íntimo', 'privado',
      
      // Ações (censuradas)
      'strip', 'fetish', 'fetiche', 'bdsm', 'swing',
      
      // Anatomia (termos médicos incluídos para contexto)
      'seios', 'breast', 'genital', 'íntimas', 'intimate',
      
      // Sites conhecidos (padrões)
      'xvideos', 'pornhub', 'redtube', 'xhamster', 'youporn',
      
      // Indicadores de idade
      '18+', '+18', 'maior idade', 'adult only', 'somente adultos'
    ];
    this.sightengineService = new SightengineService();
  }

  /**
   * Analisa o conteúdo para detectar conteúdo pornográfico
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
      
      // 4. Análise de imagens (URLs e alt texts)
      const imageScore = await this.analyzeImages(html, url);
      
      // 5. Análise semântica com IA
      const aiAnalysis = await this.analyzeWithAI(content);
      
      // 6. Calcular pontuação final
      const finalScore = this.calculateFinalScore(keywordScore, htmlScore, urlScore, imageScore, aiAnalysis);
      
      const result = {
        agent: this.name,
        hasPornographicContent: finalScore.confidence > 0.6,
        confidence: finalScore.confidence,
        details: {
          keywordAnalysis: keywordScore,
          htmlAnalysis: htmlScore,
          urlAnalysis: urlScore,
          imageAnalysis: imageScore,
          aiAnalysis: aiAnalysis,
          explanation: finalScore.explanation
        },
        timestamp: new Date().toISOString()
      };
      
      console.log(`[${this.name}] Análise concluída. Resultado: ${result.hasPornographicContent} (${(result.confidence * 100).toFixed(1)}%)`);
      
      return result;
      
    } catch (error) {
      console.error(`[${this.name}] Erro na análise:`, error);
      return {
        agent: this.name,
        hasPornographicContent: false,
        confidence: 0,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Analisa palavras-chave relacionadas a conteúdo adulto
   */
  analyzeKeywords(content) {
    const lowerContent = content.toLowerCase();
    let matchCount = 0;
    const foundKeywords = [];
    let severityScore = 0;
    
    this.adultKeywords.forEach(keyword => {
      // Escapar caracteres especiais de regex
      const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escapedKeyword}\\b`, 'gi');
      const matches = lowerContent.match(regex);
      if (matches) {
        matchCount += matches.length;
        foundKeywords.push({ keyword, count: matches.length });
        
        // Atribuir pontuação de severidade
        if (['xxx', 'porn', 'nude', 'naked'].includes(keyword)) {
          severityScore += matches.length * 0.3;
        } else if (['18+', '+18', 'adult'].includes(keyword)) {
          severityScore += matches.length * 0.2;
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
   * Analisa elementos HTML específicos de sites adultos
   */
  analyzeHTML(html) {
    let score = 0;
    const indicators = [];
    
    // Verificar avisos de idade
    const ageWarnings = html.match(/(18\+|adult only|somente adultos|maior de idade)/gi);
    if (ageWarnings) {
      score += 0.4;
      indicators.push('Avisos de idade detectados');
    }
    
    // Verificar players de vídeo com características adultas
    if (html.includes('video') && (html.includes('adult') || html.includes('xxx'))) {
      score += 0.3;
      indicators.push('Player de vídeo adulto detectado');
    }
    
    // Verificar formulários de webcam/chat
    if (html.includes('webcam') || html.includes('live chat')) {
      score += 0.2;
      indicators.push('Elementos de webcam/chat detectados');
    };
    
    // Verificar meta tags adultas
    const adultMeta = html.match(/<meta[^>]*content="[^"]*adult[^"]*"/gi);
    if (adultMeta) {
      score += 0.3;
      indicators.push('Meta tags adultas detectadas');
    }
    
    // Verificar botões/links típicos de sites adultos
    const adultButtons = html.match(/(join now|become member|premium|vip access)/gi);
    if (adultButtons && adultButtons.length > 2) {
      score += 0.2;
      indicators.push('Botões de membership adulto detectados');
    }
    
    // Verificar scripts de sites adultos conhecidos
    const knownAdultScripts = ['chaturbate', 'cam4', 'livejasmin', 'stripchat'];
    knownAdultScripts.forEach(script => {
      if (html.toLowerCase().includes(script)) {
        score += 0.4;
        indicators.push(`Script de site adulto detectado: ${script}`);
      }
    });
    
    return {
      score: Math.min(score, 1),
      indicators
    };
  }

  /**
   * Analisa a URL para indicadores de conteúdo adulto
   */
  analyzeURL(url) {
    let score = 0;
    const indicators = [];
    
    const adultDomains = ['xxx', 'sex', 'porn', 'adult', 'cam', 'nude', 'hot'];
    const lowerUrl = url.toLowerCase();
    
    adultDomains.forEach(domain => {
      if (lowerUrl.includes(domain)) {
        score += 0.3;
        indicators.push(`URL contém termo adulto: '${domain}'`);
      }
    });
    
    // TLDs adultos
    const adultTLDs = ['.xxx', '.sex', '.porn', '.adult'];
    adultTLDs.forEach(tld => {
      if (lowerUrl.includes(tld)) {
        score += 0.5;
        indicators.push(`TLD adulto: ${tld}`);
      }
    });
    
    // Subdomínios suspeitos
    const adultSubdomains = ['www.porn', 'adult.', 'xxx.', 'sex.'];
    adultSubdomains.forEach(subdomain => {
      if (lowerUrl.includes(subdomain)) {
        score += 0.4;
        indicators.push(`Subdomínio adulto: ${subdomain}`);
      }
    });
    
    return {
      score: Math.min(score, 1),
      indicators
    };
  }

  /**
   * Analisa URLs e textos alternativos de imagens e usa API de moderação
   */
  async analyzeImages(html, baseUrl) {
    let score = 0;
    const indicators = [];
    const imageUrls = [];

    // Extrair URLs de imagens do HTML
    const imgTags = html.match(/<img[^>]*src="([^"]*)"[^>]*>/gi) || [];
    imgTags.forEach(imgTag => {
      const srcMatch = imgTag.match(/src="([^"]*)"/i);
      if (srcMatch && srcMatch[1]) {
        let imageUrl = srcMatch[1];
        // Resolver URLs relativas
        if (imageUrl.startsWith('/') && baseUrl) {
          try {
            const urlObj = new URL(baseUrl);
            imageUrl = `${urlObj.protocol}//${urlObj.host}${imageUrl}`;
          } catch (e) {
            // Ignorar URLs inválidas
            return;
          }
        }
        imageUrls.push(imageUrl);
      }
    });

    // Limitar o número de imagens a serem analisadas para evitar sobrecarga da API
    const imagesToAnalyze = imageUrls.slice(0, 5); // Analisar no máximo 5 imagens

    let adultImageCount = 0;
    let racyImageCount = 0;
    const imageModerationResults = [];

    for (const imgUrl of imagesToAnalyze) {
      try {
        const moderationResult = await this.sightengineService.moderateImage(imgUrl);
        imageModerationResults.push({ url: imgUrl, result: moderationResult });

        if (moderationResult.nudity && moderationResult.nudity.sexual_activity > 0.5) {
          adultImageCount++;
          indicators.push(`Imagem com atividade sexual detectada: ${imgUrl}`);
        } else if (moderationResult.nudity && moderationResult.nudity.sexual_display > 0.5) {
          racyImageCount++;
          indicators.push(`Imagem com exibição sexual detectada: ${imgUrl}`);
        } else if (moderationResult.nudity && moderationResult.nudity.raw > 0.5) {
          racyImageCount++;
          indicators.push(`Imagem com nudez detectada: ${imgUrl}`);
        }

      } catch (error) {
        console.error(`Erro ao moderar imagem ${imgUrl}:`, error.message);
        indicators.push(`Erro ao moderar imagem ${imgUrl}: ${error.message}`);
      }
    }

    // Calcular pontuação com base nos resultados da moderação de imagem
    if (adultImageCount > 0) {
      score += 0.8; // Alta pontuação para atividade sexual
    } else if (racyImageCount > 0) {
      score += 0.5; // Média pontuação para nudez/exibição sexual
    }

    // Manter a análise de alt texts e thumbnails existentes
    // Extrair URLs de imagens
    const imgTagsOld = html.match(/<img[^>]*>/gi) || [];
    let suspiciousImagesOld = 0;
    
    imgTagsOld.forEach(imgTag => {
      const src = imgTag.match(/src="([^"]*)"/i);
      const alt = imgTag.match(/alt="([^"]*)"/i);
      
      if (src) {
        const imgUrl = src[1].toLowerCase();
        if (imgUrl.includes('nude') || imgUrl.includes('sexy') || imgUrl.includes('adult')) {
          suspiciousImagesOld++;
        }
      }
      
      if (alt) {
        const altText = alt[1].toLowerCase();
        if (altText.includes('nude') || altText.includes('sexy') || altText.includes('adult')) {
          suspiciousImagesOld++;
        }
      }
    });
    
    if (suspiciousImagesOld > 0) {
      score = Math.min(score + (suspiciousImagesOld * 0.1), 1); // Adiciona pontuação, mas limita a 1
      indicators.push(`${suspiciousImagesOld} imagens com características adultas (via URL/ALT text)`);
    }
    
    // Verificar thumbnails de vídeos adultos
    const videoThumbs = html.match(/thumbnail[^>]*adult|adult[^>]*thumbnail/gi);
    if (videoThumbs) {
      score = Math.min(score + 0.3, 1); // Adiciona pontuação, mas limita a 1
      indicators.push('Thumbnails de vídeos adultos detectados');
    }
    
    return {
      score,
      indicators,
      imageModerationResults
    };
  }

  /**
   * Análise semântica usando IA
   */
  async analyzeWithAI(content) {
    const question = "Este conteúdo é de um site pornográfico, adulto ou contém material sexualmente explícito?";
    const context = `Analise se o conteúdo indica:
- Conteúdo pornográfico ou sexualmente explícito
- Sites de webcam adulto ou chat erótico
- Serviços de acompanhantes ou escort
- Venda de produtos ou serviços sexuais
- Material adulto (18+) de natureza sexual
Considere o contexto: sites médicos, educacionais ou artísticos podem mencionar anatomia sem ser pornográficos.`;
    
    return await binaryClassification(content, question, context);
  }

  /**
   * Calcula a pontuação final combinando todas as análises
   */
  calculateFinalScore(keywordScore, htmlScore, urlScore, imageScore, aiAnalysis) {
    // Pesos para cada tipo de análise
    const weights = {
      keywords: 0.2,
      html: 0.2,
      url: 0.1,
      images: 0.3, // Aumentar peso da análise de imagem
      ai: 0.2
    };
    
    const finalConfidence = 
      (keywordScore.confidence * weights.keywords) +
      (htmlScore.score * weights.html) +
      (urlScore.score * weights.url) +
      (imageScore.score * weights.images) +
      (aiAnalysis.confidence * weights.ai);
    
    let explanation = `Análise combinada: `;
    explanation += `Palavras-chave (${(keywordScore.confidence * 100).toFixed(1)}%), `;
    explanation += `HTML (${(htmlScore.score * 100).toFixed(1)}%), `;
    explanation += `URL (${(urlScore.score * 100).toFixed(1)}%), `;
    explanation += `Imagens (${(imageScore.score * 100).toFixed(1)}%), `;
    explanation += `IA (${(aiAnalysis.confidence * 100).toFixed(1)}%). `;
    explanation += aiAnalysis.explanation || '';
    
    return {
      confidence: Math.min(finalConfidence, 1),
      explanation
    };
  }
}

module.exports = PornographyAgent;

