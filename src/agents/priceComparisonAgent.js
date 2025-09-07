const { callOpenAI } = require('../config/openai');
const axios = require('axios');

/**
 * Agente especializado em comparação de preços de produtos
 */
class PriceComparisonAgent {
  constructor() {
    this.name = 'PriceComparisonAgent';
    this.description = 'Extrai preços de produtos e compara com preços de mercado';
  }

  /**
   * Analisa o conteúdo para extrair e comparar preços de produtos
   * @param {string} content - Conteúdo textual do site
   * @param {string} html - HTML do site
   * @param {string} url - URL do site
   * @returns {Promise<Object>} Resultado da análise
   */
  async analyze(content, html, url) {
    try {
      console.log(`[${this.name}] Iniciando análise para: ${url}`);
      
      // 1. Extrair produtos e preços do site
      const productExtraction = await this.extractProductsAndPrices(content, html);
      
      // 2. Normalizar nomes de produtos
      const normalizedProducts = await this.normalizeProductNames(productExtraction.products);
      
      // 3. Buscar preços de referência (simulado - em produção usaria APIs reais)
      const priceComparisons = await this.compareWithMarketPrices(normalizedProducts);
      
      // 4. Analisar padrões de preços
      const priceAnalysis = this.analyzePricePatterns(productExtraction.products);
      
      const result = {
        agent: this.name,
        hasProducts: productExtraction.products.length > 0,
        productsFound: productExtraction.products.length,
        details: {
          extractedProducts: productExtraction.products,
          normalizedProducts: normalizedProducts,
          priceComparisons: priceComparisons,
          priceAnalysis: priceAnalysis,
          summary: this.generateSummary(productExtraction.products, priceComparisons, priceAnalysis)
        },
        timestamp: new Date().toISOString()
      };
      
      console.log(`[${this.name}] Análise concluída. ${result.productsFound} produtos encontrados.`);
      
      return result;
      
    } catch (error) {
      console.error(`[${this.name}] Erro na análise:`, error);
      return {
        agent: this.name,
        hasProducts: false,
        productsFound: 0,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Extrai produtos e preços do conteúdo do site
   */
  async extractProductsAndPrices(content, html) {
    const products = [];
    
    // 1. Extrair preços usando regex
    const priceRegexes = [
      /R\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)/g,  // R$ 1.234,56
      /(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)\s*reais?/gi, // 1234,56 reais
      /por\s*R\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)/gi, // por R$ 123,45
      /preço:?\s*R\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)/gi // preço: R$ 123,45
    ];
    
    const foundPrices = [];
    priceRegexes.forEach(regex => {
      let match;
      while ((match = regex.exec(content)) !== null) {
        const priceStr = match[1] || match[0];
        const price = this.parsePrice(priceStr);
        if (price > 0) {
          foundPrices.push({
            originalText: match[0],
            price: price,
            position: match.index
          });
        }
      }
    });
    
    // 2. Usar IA para extrair produtos e associar com preços
    if (foundPrices.length > 0) {
      const aiExtraction = await this.extractProductsWithAI(content, foundPrices);
      products.push(...aiExtraction);
    }
    
    // 3. Extrair produtos de elementos HTML estruturados
    const htmlProducts = this.extractProductsFromHTML(html);
    products.push(...htmlProducts);
    
    return {
      products: products.slice(0, 20), // Limitar a 20 produtos
      totalPricesFound: foundPrices.length
    };
  }

  /**
   * Converte string de preço para número
   */
  parsePrice(priceStr) {
    try {
      // Remove R$, espaços e converte vírgula para ponto
      const cleanPrice = priceStr
        .replace(/R\$|reais?/gi, '')
        .replace(/\s/g, '')
        .replace(/\./g, '') // Remove pontos de milhares
        .replace(',', '.'); // Converte vírgula decimal para ponto
      
      return parseFloat(cleanPrice) || 0;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Usa IA para extrair produtos e associá-los com preços
   */
  async extractProductsWithAI(content, foundPrices) {
    try {
      const systemMessage = `Você é um especialista em extração de dados de e-commerce. 
Sua tarefa é identificar produtos e seus preços no conteúdo fornecido.
Responda SEMPRE no formato JSON:
{
  "products": [
    {
      "name": "nome do produto",
      "price": preço_numérico,
      "category": "categoria estimada",
      "description": "descrição breve se disponível"
    }
  ]
}`;

      const prompt = `Analise o conteúdo abaixo e extraia produtos com seus preços.
Preços encontrados: ${foundPrices.map(p => p.originalText).join(', ')}

Conteúdo:
${content.substring(0, 2000)}...

Extraia produtos e associe com os preços encontrados. Se não conseguir associar um preço a um produto específico, não inclua.`;

      const response = await callOpenAI(prompt, systemMessage);
      const parsed = JSON.parse(response);
      
      return parsed.products || [];
    } catch (error) {
      console.error('Erro na extração com IA:', error);
      return [];
    }
  }

  /**
   * Extrai produtos de elementos HTML estruturados
   */
  extractProductsFromHTML(html) {
    const products = [];
    
    // Procurar por estruturas comuns de e-commerce
    const productPatterns = [
      // Divs com classes relacionadas a produtos
      /<div[^>]*class="[^"]*product[^"]*"[^>]*>(.*?)<\/div>/gis,
      /<div[^>]*class="[^"]*item[^"]*"[^>]*>(.*?)<\/div>/gis,
      // Articles de produtos
      /<article[^>]*>(.*?)<\/article>/gis
    ];
    
    productPatterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(html)) !== null && products.length < 10) {
        const productHtml = match[1];
        const product = this.parseProductFromHTML(productHtml);
        if (product) {
          products.push(product);
        }
      }
    });
    
    return products;
  }

  /**
   * Analisa um bloco HTML para extrair informações do produto
   */
  parseProductFromHTML(productHtml) {
    try {
      // Extrair nome do produto
      const namePatterns = [
        /<h[1-6][^>]*>(.*?)<\/h[1-6]>/i,
        /<[^>]*class="[^"]*title[^"]*"[^>]*>(.*?)<\/[^>]*>/i,
        /<[^>]*class="[^"]*name[^"]*"[^>]*>(.*?)<\/[^>]*>/i
      ];
      
      let productName = '';
      for (const pattern of namePatterns) {
        const match = productHtml.match(pattern);
        if (match) {
          productName = match[1].replace(/<[^>]*>/g, '').trim();
          break;
        }
      }
      
      // Extrair preço
      const pricePatterns = [
        /R\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)/,
        /<[^>]*class="[^"]*price[^"]*"[^>]*>.*?R\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?).*?<\/[^>]*>/i
      ];
      
      let price = 0;
      for (const pattern of pricePatterns) {
        const match = productHtml.match(pattern);
        if (match) {
          price = this.parsePrice(match[1]);
          break;
        }
      }
      
      if (productName && price > 0) {
        return {
          name: productName,
          price: price,
          category: 'Não especificada',
          description: '',
          source: 'HTML'
        };
      }
      
      return null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Normaliza nomes de produtos usando IA
   */
  async normalizeProductNames(products) {
    if (products.length === 0) return [];
    
    try {
      const systemMessage = `Você é um especialista em categorização de produtos. 
Normalize os nomes dos produtos fornecidos para facilitar comparações de preço.
Responda no formato JSON:
{
  "normalized": [
    {
      "original": "nome original",
      "normalized": "nome normalizado",
      "category": "categoria",
      "brand": "marca se identificada"
    }
  ]
}`;

      const productNames = products.map(p => p.name).slice(0, 10);
      const prompt = `Normalize estes nomes de produtos:
${productNames.join('\n')}

Remova informações irrelevantes, padronize termos e identifique categorias e marcas.`;

      const response = await callOpenAI(prompt, systemMessage);
      const parsed = JSON.parse(response);
      
      return parsed.normalized || [];
    } catch (error) {
      console.error('Erro na normalização:', error);
      return products.map(p => ({
        original: p.name,
        normalized: p.name,
        category: p.category || 'Não especificada',
        brand: 'Não identificada'
      }));
    }
  }

  /**
   * Compara preços com preços de mercado (simulado)
   */
  async compareWithMarketPrices(normalizedProducts) {
    const comparisons = [];
    
    for (const product of normalizedProducts.slice(0, 5)) {
      try {
        // Em produção, aqui faria chamadas para APIs reais como:
        // - Google Shopping API
        // - Amazon Product API
        // - Mercado Livre API
        // - Buscapé API
        
        // Por enquanto, simularemos dados de comparação
        const marketData = await this.simulateMarketPriceSearch(product);
        
        comparisons.push({
          product: product,
          marketData: marketData,
          analysis: this.analyzeProductPrice(product, marketData)
        });
        
        // Delay para evitar rate limiting em APIs reais
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (error) {
        console.error(`Erro ao buscar preços para ${product.normalized}:`, error);
      }
    }
    
    return comparisons;
  }

  /**
   * Simula busca de preços de mercado (substituir por APIs reais em produção)
   */
  async simulateMarketPriceSearch(product) {
    // Simular dados de mercado baseados na categoria
    const categoryMultipliers = {
      'eletrônicos': { min: 0.8, max: 1.5, avg: 1.1 },
      'roupas': { min: 0.6, max: 2.0, avg: 1.2 },
      'livros': { min: 0.7, max: 1.3, avg: 0.9 },
      'casa': { min: 0.9, max: 1.4, avg: 1.1 },
      'default': { min: 0.8, max: 1.6, avg: 1.2 }
    };
    
    const multiplier = categoryMultipliers[product.category.toLowerCase()] || categoryMultipliers.default;
    
    // Simular preço base (em produção viria de APIs)
    const basePrice = 100; // Seria extraído do produto original
    
    return {
      averagePrice: basePrice * multiplier.avg,
      minPrice: basePrice * multiplier.min,
      maxPrice: basePrice * multiplier.max,
      sources: ['Mercado Livre', 'Amazon', 'Magazine Luiza'], // Simulado
      lastUpdated: new Date().toISOString(),
      confidence: 0.7 // Simulado
    };
  }

  /**
   * Analisa o preço do produto em relação ao mercado
   */
  analyzeProductPrice(product, marketData) {
    const productPrice = 100; // Em produção, viria do produto extraído
    const avgPrice = marketData.averagePrice;
    
    const difference = ((productPrice - avgPrice) / avgPrice) * 100;
    
    let status = 'normal';
    let recommendation = 'Preço dentro da média de mercado';
    
    if (difference < -20) {
      status = 'muito_barato';
      recommendation = 'Preço muito abaixo da média - verificar qualidade/autenticidade';
    } else if (difference < -10) {
      status = 'barato';
      recommendation = 'Preço abaixo da média - boa oportunidade';
    } else if (difference > 20) {
      status = 'caro';
      recommendation = 'Preço acima da média - considerar outras opções';
    } else if (difference > 10) {
      status = 'um_pouco_caro';
      recommendation = 'Preço ligeiramente acima da média';
    }
    
    return {
      status,
      difference: difference.toFixed(1),
      recommendation,
      confidence: marketData.confidence
    };
  }

  /**
   * Analisa padrões gerais de preços no site
   */
  analyzePricePatterns(products) {
    if (products.length === 0) {
      return {
        hasProducts: false,
        message: 'Nenhum produto com preço encontrado'
      };
    }
    
    const prices = products.map(p => p.price).filter(p => p > 0);
    
    if (prices.length === 0) {
      return {
        hasProducts: false,
        message: 'Produtos encontrados mas sem preços válidos'
      };
    }
    
    const avgPrice = prices.reduce((sum, price) => sum + price, 0) / prices.length;
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    
    // Analisar distribuição de preços
    const priceRanges = {
      'até R$ 50': prices.filter(p => p <= 50).length,
      'R$ 51-200': prices.filter(p => p > 50 && p <= 200).length,
      'R$ 201-500': prices.filter(p => p > 200 && p <= 500).length,
      'R$ 501-1000': prices.filter(p => p > 500 && p <= 1000).length,
      'acima R$ 1000': prices.filter(p => p > 1000).length
    };
    
    // Detectar possíveis padrões suspeitos
    const suspiciousPatterns = [];
    
    // Preços muito uniformes (possível site fake)
    const uniquePrices = [...new Set(prices)];
    if (uniquePrices.length < prices.length * 0.3) {
      suspiciousPatterns.push('Muitos produtos com preços idênticos');
    }
    
    // Preços muito baixos em geral
    if (avgPrice < 10 && prices.length > 5) {
      suspiciousPatterns.push('Preços médios muito baixos - possível site suspeito');
    }
    
    // Preços com padrões matemáticos suspeitos
    const roundPrices = prices.filter(p => p % 10 === 0).length;
    if (roundPrices > prices.length * 0.8) {
      suspiciousPatterns.push('Muitos preços "redondos" - possível geração automática');
    }
    
    return {
      hasProducts: true,
      totalProducts: products.length,
      pricesAnalyzed: prices.length,
      statistics: {
        average: avgPrice.toFixed(2),
        minimum: minPrice.toFixed(2),
        maximum: maxPrice.toFixed(2),
        range: (maxPrice - minPrice).toFixed(2)
      },
      priceRanges,
      suspiciousPatterns
    };
  }

  /**
   * Gera resumo da análise
   */
  generateSummary(products, comparisons, priceAnalysis) {
    let summary = '';
    
    if (!priceAnalysis.hasProducts) {
      summary = 'Nenhum produto com preço foi encontrado no site.';
    } else {
      summary = `Encontrados ${priceAnalysis.totalProducts} produtos. `;
      summary += `Preço médio: R$ ${priceAnalysis.statistics.average}. `;
      
      if (priceAnalysis.suspiciousPatterns.length > 0) {
        summary += `Padrões suspeitos detectados: ${priceAnalysis.suspiciousPatterns.join(', ')}. `;
      }
      
      if (comparisons.length > 0) {
        const cheapProducts = comparisons.filter(c => c.analysis.status === 'barato' || c.analysis.status === 'muito_barato');
        const expensiveProducts = comparisons.filter(c => c.analysis.status === 'caro');
        
        if (cheapProducts.length > 0) {
          summary += `${cheapProducts.length} produto(s) com preços abaixo da média. `;
        }
        if (expensiveProducts.length > 0) {
          summary += `${expensiveProducts.length} produto(s) com preços acima da média. `;
        }
      }
    }
    
    return summary;
  }
}

module.exports = PriceComparisonAgent;

