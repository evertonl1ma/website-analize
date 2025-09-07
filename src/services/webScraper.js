const axios = require('axios');
const cheerio = require('cheerio');
const puppeteer = require('puppeteer');

/**
 * Serviço de Web Scraping para extrair conteúdo de sites
 */
class WebScraper {
  
  constructor() {
    this.timeout = 30000; // 30 segundos
    this.maxContentLength = 100000; // 100KB de texto
    this.userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36';
  }
  
  /**
   * Extrai conteúdo de um site usando múltiplas estratégias
   * @param {string} url - URL do site a ser analisado
   * @returns {Promise<Object>} Conteúdo extraído do site
   */
  async scrapeWebsite(url) {
    console.log(`[WebScraper] Iniciando extração para: ${url}`);
    
    try {
      // Tentar primeiro com Axios + Cheerio (mais rápido)
      const axiosResult = await this.scrapeWithAxios(url);
      
      if (axiosResult.success && axiosResult.content.length > 500) {
        console.log(`[WebScraper] Extração bem-sucedida com Axios (${axiosResult.content.length} caracteres)`);
        return axiosResult;
      }
      
      console.log(`[WebScraper] Axios não obteve conteúdo suficiente, tentando com Puppeteer...`);
      
      // Se Axios falhar ou não obtiver conteúdo suficiente, usar Puppeteer
      const puppeteerResult = await this.scrapeWithPuppeteer(url);
      
      if (puppeteerResult.success) {
        console.log(`[WebScraper] Extração bem-sucedida com Puppeteer (${puppeteerResult.content.length} caracteres)`);
        return puppeteerResult;
      }
      
      // Se ambos falharem, retornar o melhor resultado disponível
      return axiosResult.content.length > puppeteerResult.content.length ? axiosResult : puppeteerResult;
      
    } catch (error) {
      console.error(`[WebScraper] Erro na extração:`, error);
      return {
        success: false,
        error: error.message,
        content: '',
        html: '',
        title: '',
        description: '',
        images: []
      };
    }
  }
  
  /**
   * Extrai conteúdo usando Axios + Cheerio (para sites estáticos)
   * @param {string} url - URL do site
   * @returns {Promise<Object>} Resultado da extração
   */
  async scrapeWithAxios(url) {
    try {
      console.log(`[WebScraper] Tentando extração com Axios...`);
      
      const response = await axios.get(url, {
        timeout: this.timeout,
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
          'Accept-Encoding': 'gzip, deflate, br',
          'DNT': '1',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1'
        },
        maxRedirects: 5,
        validateStatus: (status) => status < 400 // Aceitar redirects
      });
      
      const html = response.data;
      const $ = cheerio.load(html);
      
      // Extrair informações básicas
      const title = $('title').text().trim() || '';
      const description = $('meta[name="description"]').attr('content') || 
                         $('meta[property="og:description"]').attr('content') || '';
      
      // Remover scripts, styles e outros elementos não relevantes
      $('script, style, nav, header, footer, aside, .advertisement, .ads, .cookie-banner').remove();
      
      // Extrair texto principal
      const textContent = this.extractTextContent($);
      
      // Extrair URLs de imagens
      const images = this.extractImages($, url);
      
      // Limitar tamanho do conteúdo
      const limitedContent = textContent.length > this.maxContentLength 
        ? textContent.substring(0, this.maxContentLength) + '...'
        : textContent;
      
      return {
        success: true,
        method: 'axios',
        content: limitedContent,
        html: html,
        title: title,
        description: description,
        images: images,
        contentLength: textContent.length,
        statusCode: response.status
      };
      
    } catch (error) {
      console.error(`[WebScraper] Erro com Axios:`, error.message);
      return {
        success: false,
        method: 'axios',
        error: error.message,
        content: '',
        html: '',
        title: '',
        description: '',
        images: []
      };
    }
  }
  
  /**
   * Extrai conteúdo usando Puppeteer (para sites com JavaScript)
   * @param {string} url - URL do site
   * @returns {Promise<Object>} Resultado da extração
   */
  async scrapeWithPuppeteer(url) {
    let browser = null;
    
    try {
      console.log(`[WebScraper] Tentando extração com Puppeteer...`);
      
      browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu'
        ]
      });
      
      const page = await browser.newPage();
      
      // Configurar página
      await page.setUserAgent(this.userAgent);
      await page.setViewport({ width: 1366, height: 768 });
      
      // Bloquear recursos desnecessários para acelerar
      await page.setRequestInterception(true);
      page.on('request', (req) => {
        const resourceType = req.resourceType();
        if (['stylesheet', 'font', 'image'].includes(resourceType)) {
          req.abort();
        } else {
          req.continue();
        }
      });
      
      // Navegar para a página
      await page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: this.timeout
      });
      
      // Aguardar um pouco para JavaScript carregar
      await page.waitForTimeout(2000);
      
      // Extrair informações
      const pageData = await page.evaluate(() => {
        // Remover elementos desnecessários
        const elementsToRemove = document.querySelectorAll('script, style, nav, header, footer, aside, .advertisement, .ads, .cookie-banner');
        elementsToRemove.forEach(el => el.remove());
        
        // Extrair título
        const title = document.title || '';
        
        // Extrair descrição
        const descriptionMeta = document.querySelector('meta[name="description"]') || 
                               document.querySelector('meta[property="og:description"]');
        const description = descriptionMeta ? descriptionMeta.getAttribute('content') : '';
        
        // Extrair texto do body
        const bodyText = document.body ? document.body.innerText : '';
        
        // Extrair HTML
        const html = document.documentElement.outerHTML;
        
        // Extrair URLs de imagens
        const images = Array.from(document.querySelectorAll('img')).map(img => ({
          src: img.src,
          alt: img.alt || '',
          title: img.title || ''
        })).filter(img => img.src && !img.src.startsWith('data:'));
        
        return {
          title: title.trim(),
          description: description.trim(),
          content: bodyText.trim(),
          html: html,
          images: images
        };
      });
      
      // Limitar tamanho do conteúdo
      const limitedContent = pageData.content.length > this.maxContentLength 
        ? pageData.content.substring(0, this.maxContentLength) + '...'
        : pageData.content;
      
      return {
        success: true,
        method: 'puppeteer',
        content: limitedContent,
        html: pageData.html,
        title: pageData.title,
        description: pageData.description,
        images: pageData.images.slice(0, 20), // Limitar a 20 imagens
        contentLength: pageData.content.length
      };
      
    } catch (error) {
      console.error(`[WebScraper] Erro com Puppeteer:`, error.message);
      return {
        success: false,
        method: 'puppeteer',
        error: error.message,
        content: '',
        html: '',
        title: '',
        description: '',
        images: []
      };
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }
  
  /**
   * Extrai texto limpo do HTML usando Cheerio
   * @param {Object} $ - Instância do Cheerio
   * @returns {string} Texto extraído
   */
  extractTextContent($) {
    // Priorizar conteúdo principal
    const mainSelectors = [
      'main',
      '[role="main"]',
      '.main-content',
      '.content',
      '.post-content',
      '.article-content',
      'article',
      '.entry-content'
    ];
    
    let mainContent = '';
    
    // Tentar encontrar conteúdo principal
    for (const selector of mainSelectors) {
      const element = $(selector).first();
      if (element.length > 0) {
        mainContent = element.text().trim();
        if (mainContent.length > 200) {
          break;
        }
      }
    }
    
    // Se não encontrar conteúdo principal suficiente, usar body
    if (mainContent.length < 200) {
      mainContent = $('body').text().trim();
    }
    
    // Limpar texto
    return this.cleanText(mainContent);
  }
  
  /**
   * Extrai URLs de imagens
   * @param {Object} $ - Instância do Cheerio
   * @param {string} baseUrl - URL base para resolver URLs relativos
   * @returns {Array} Lista de imagens
   */
  extractImages($, baseUrl) {
    const images = [];
    
    $('img').each((i, elem) => {
      const src = $(elem).attr('src');
      const alt = $(elem).attr('alt') || '';
      const title = $(elem).attr('title') || '';
      
      if (src && !src.startsWith('data:')) {
        let fullUrl = src;
        
        // Resolver URLs relativos
        if (src.startsWith('/')) {
          const urlObj = new URL(baseUrl);
          fullUrl = `${urlObj.protocol}//${urlObj.host}${src}`;
        } else if (!src.startsWith('http')) {
          try {
            fullUrl = new URL(src, baseUrl).href;
          } catch (error) {
            // Ignorar URLs inválidos
            return;
          }
        }
        
        images.push({
          src: fullUrl,
          alt: alt,
          title: title
        });
      }
    });
    
    return images.slice(0, 20); // Limitar a 20 imagens
  }
  
  /**
   * Limpa e normaliza texto extraído
   * @param {string} text - Texto a ser limpo
   * @returns {string} Texto limpo
   */
  cleanText(text) {
    return text
      // Remover múltiplas quebras de linha
      .replace(/\n\s*\n/g, '\n')
      // Remover múltiplos espaços
      .replace(/\s+/g, ' ')
      // Remover espaços no início e fim
      .trim();
  }
  
  /**
   * Valida se uma URL é acessível
   * @param {string} url - URL a ser validada
   * @returns {Promise<boolean>} True se a URL for acessível
   */
  async validateUrl(url) {
    try {
      const response = await axios.head(url, {
        timeout: 10000,
        headers: { 'User-Agent': this.userAgent }
      });
      
      return response.status < 400;
    } catch (error) {
      return false;
    }
  }
  
  /**
   * Obtém informações básicas de uma URL sem fazer scraping completo
   * @param {string} url - URL do site
   * @returns {Promise<Object>} Informações básicas
   */
  async getBasicInfo(url) {
    try {
      const response = await axios.get(url, {
        timeout: 10000,
        headers: { 'User-Agent': this.userAgent },
        maxRedirects: 3
      });
      
      const $ = cheerio.load(response.data);
      
      return {
        success: true,
        title: $('title').text().trim() || '',
        description: $('meta[name="description"]').attr('content') || '',
        statusCode: response.status,
        contentType: response.headers['content-type'] || '',
        contentLength: response.data.length
      };
      
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = new WebScraper();

