/**
 * Agente especializado em detectar formulários de contato
 */
class ContactFormAgent {
  constructor() {
    this.name = 'ContactFormAgent';
    this.description = 'Detecta se um site possui formulários de contato';
    
    // Palavras-chave relacionadas a formulários de contato
    this.contactKeywords = [
      'contato', 'contact', 'fale conosco', 'contact us', 'entre em contato',
      'formulário', 'form', 'enviar mensagem', 'send message', 'get in touch',
      'atendimento', 'suporte', 'support', 'help', 'ajuda',
      'dúvidas', 'questions', 'feedback', 'comentários', 'comments'
    ];
    
    // Campos típicos de formulários de contato
    this.formFields = [
      'nome', 'name', 'email', 'e-mail', 'telefone', 'phone', 'tel',
      'assunto', 'subject', 'mensagem', 'message', 'comentário', 'comment',
      'empresa', 'company', 'organização', 'organization'
    ];
  }

  /**
   * Analisa o conteúdo para detectar formulários de contato
   * @param {string} content - Conteúdo textual do site
   * @param {string} html - HTML do site
   * @param {string} url - URL do site
   * @returns {Promise<Object>} Resultado da análise
   */
  async analyze(content, html, url) {
    try {
      console.log(`[${this.name}] Iniciando análise para: ${url}`);
      
      // 1. Análise de formulários HTML
      const formAnalysis = this.analyzeHTMLForms(html);
      
      // 2. Análise de palavras-chave relacionadas a contato
      const keywordAnalysis = this.analyzeContactKeywords(content);
      
      // 3. Análise de links de contato
      const linkAnalysis = this.analyzeContactLinks(html);
      
      // 4. Análise de informações de contato
      const contactInfoAnalysis = this.analyzeContactInfo(content);
      
      // 5. Calcular pontuação final
      const finalScore = this.calculateFinalScore(formAnalysis, keywordAnalysis, linkAnalysis, contactInfoAnalysis);
      
      const result = {
        agent: this.name,
        hasContactForm: finalScore.hasForm,
        confidence: finalScore.confidence,
        details: {
          formAnalysis: formAnalysis,
          keywordAnalysis: keywordAnalysis,
          linkAnalysis: linkAnalysis,
          contactInfoAnalysis: contactInfoAnalysis,
          explanation: finalScore.explanation
        },
        timestamp: new Date().toISOString()
      };
      
      console.log(`[${this.name}] Análise concluída. Resultado: ${result.hasContactForm} (${(result.confidence * 100).toFixed(1)}%)`);
      
      return result;
      
    } catch (error) {
      console.error(`[${this.name}] Erro na análise:`, error);
      return {
        agent: this.name,
        hasContactForm: false,
        confidence: 0,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Analisa formulários HTML em busca de formulários de contato
   */
  analyzeHTMLForms(html) {
    const forms = [];
    let hasContactForm = false;
    let confidence = 0;
    
    // Extrair todos os formulários
    const formMatches = html.match(/<form[^>]*>[\s\S]*?<\/form>/gi) || [];
    
    formMatches.forEach((formHtml, index) => {
      const formAnalysis = this.analyzeIndividualForm(formHtml, index);
      forms.push(formAnalysis);
      
      if (formAnalysis.isContactForm) {
        hasContactForm = true;
        confidence = Math.max(confidence, formAnalysis.confidence);
      }
    });
    
    // Verificar inputs soltos (formulários sem tag form explícita)
    if (!hasContactForm) {
      const looseInputAnalysis = this.analyzeLooseInputs(html);
      if (looseInputAnalysis.hasContactElements) {
        hasContactForm = true;
        confidence = looseInputAnalysis.confidence;
        forms.push({
          type: 'loose_inputs',
          ...looseInputAnalysis
        });
      }
    }
    
    return {
      hasContactForm,
      confidence,
      formsFound: forms.length,
      forms: forms
    };
  }

  /**
   * Analisa um formulário individual
   */
  analyzeIndividualForm(formHtml, index) {
    let score = 0;
    const foundFields = [];
    const indicators = [];
    
    // Verificar action do formulário
    const actionMatch = formHtml.match(/action="([^"]*)"/i);
    if (actionMatch) {
      const action = actionMatch[1].toLowerCase();
      if (action.includes('contact') || action.includes('send') || action.includes('mail')) {
        score += 0.3;
        indicators.push(`Action suspeita de contato: ${action}`);
      }
    }
    
    // Verificar campos de input
    const inputMatches = formHtml.match(/<input[^>]*>/gi) || [];
    inputMatches.forEach(input => {
      const nameMatch = input.match(/name="([^"]*)"/i);
      const idMatch = input.match(/id="([^"]*)"/i);
      const typeMatch = input.match(/type="([^"]*)"/i);
      const placeholderMatch = input.match(/placeholder="([^"]*)"/i);
      
      const fieldName = (nameMatch ? nameMatch[1] : '') + ' ' + 
                       (idMatch ? idMatch[1] : '') + ' ' + 
                       (placeholderMatch ? placeholderMatch[1] : '');
      
      this.formFields.forEach(field => {
        if (fieldName.toLowerCase().includes(field)) {
          foundFields.push(field);
          score += 0.15;
        }
      });
      
      // Verificar tipos específicos
      if (typeMatch) {
        const type = typeMatch[1].toLowerCase();
        if (type === 'email') {
          score += 0.2;
          foundFields.push('email');
        } else if (type === 'tel') {
          score += 0.15;
          foundFields.push('telefone');
        }
      }
    });
    
    // Verificar textareas (campo de mensagem)
    const textareaMatches = formHtml.match(/<textarea[^>]*>/gi) || [];
    if (textareaMatches.length > 0) {
      score += 0.2;
      foundFields.push('textarea');
      indicators.push('Campo de texto longo detectado (provável mensagem)');
    }
    
    // Verificar botões de envio
    const submitMatches = formHtml.match(/<(input|button)[^>]*type="submit"[^>]*>|<button[^>]*>.*?(enviar|send|submit).*?<\/button>/gi) || [];
    if (submitMatches.length > 0) {
      score += 0.1;
      indicators.push('Botão de envio detectado');
    }
    
    const isContactForm = score > 0.4 && foundFields.length >= 2;
    
    return {
      index,
      isContactForm,
      confidence: Math.min(score, 1),
      foundFields: [...new Set(foundFields)], // Remove duplicatas
      indicators
    };
  }

  /**
   * Analisa inputs soltos (sem formulário explícito)
   */
  analyzeLooseInputs(html) {
    let score = 0;
    const foundElements = [];
    
    // Verificar inputs de email soltos
    const emailInputs = html.match(/<input[^>]*type="email"[^>]*>/gi) || [];
    if (emailInputs.length > 0) {
      score += 0.3;
      foundElements.push('email_input');
    }
    
    // Verificar textareas soltas
    const textareas = html.match(/<textarea[^>]*>/gi) || [];
    if (textareas.length > 0) {
      score += 0.2;
      foundElements.push('textarea');
    }
    
    // Verificar inputs com nomes relacionados a contato
    this.formFields.forEach(field => {
      const regex = new RegExp(`<input[^>]*name="[^"]*${field}[^"]*"[^>]*>`, 'gi');
      if (html.match(regex)) {
        score += 0.1;
        foundElements.push(field);
      }
    });
    
    return {
      hasContactElements: score > 0.2,
      confidence: Math.min(score, 0.7), // Máximo menor para inputs soltos
      foundElements
    };
  }

  /**
   * Analisa palavras-chave relacionadas a contato
   */
  analyzeContactKeywords(content) {
    const lowerContent = content.toLowerCase();
    let matchCount = 0;
    const foundKeywords = [];
    
    this.contactKeywords.forEach(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
      const matches = lowerContent.match(regex);
      if (matches) {
        matchCount += matches.length;
        foundKeywords.push({ keyword, count: matches.length });
      }
    });
    
    const keywordDensity = matchCount / content.split(' ').length;
    const confidence = Math.min(keywordDensity * 50, 1); // Fator de escala
    
    return {
      matchCount,
      keywordDensity,
      confidence,
      foundKeywords: foundKeywords.slice(0, 5)
    };
  }

  /**
   * Analisa links relacionados a contato
   */
  analyzeContactLinks(html) {
    let score = 0;
    const foundLinks = [];
    
    // Verificar links com href relacionados a contato
    const linkMatches = html.match(/<a[^>]*href="[^"]*"[^>]*>.*?<\/a>/gi) || [];
    
    linkMatches.forEach(link => {
      const hrefMatch = link.match(/href="([^"]*)"/i);
      const linkText = link.replace(/<[^>]*>/g, '').toLowerCase();
      
      if (hrefMatch) {
        const href = hrefMatch[1].toLowerCase();
        
        // Verificar mailto links
        if (href.startsWith('mailto:')) {
          score += 0.4;
          foundLinks.push({ type: 'mailto', href });
        }
        
        // Verificar links para páginas de contato
        if (href.includes('contact') || href.includes('contato')) {
          score += 0.3;
          foundLinks.push({ type: 'contact_page', href });
        }
      }
      
      // Verificar texto do link
      this.contactKeywords.forEach(keyword => {
        if (linkText.includes(keyword)) {
          score += 0.1;
          foundLinks.push({ type: 'contact_text', text: linkText.substring(0, 50) });
        }
      });
    });
    
    return {
      score: Math.min(score, 1),
      foundLinks: foundLinks.slice(0, 10)
    };
  }

  /**
   * Analisa informações de contato (telefone, email, endereço)
   */
  analyzeContactInfo(content) {
    let score = 0;
    const foundInfo = [];
    
    // Verificar emails
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const emails = content.match(emailRegex) || [];
    if (emails.length > 0) {
      score += 0.3;
      foundInfo.push({ type: 'email', count: emails.length });
    }
    
    // Verificar telefones (formato brasileiro e internacional)
    const phoneRegex = /(\+55\s?)?\(?\d{2}\)?\s?\d{4,5}-?\d{4}|\(\d{2}\)\s?\d{4,5}-?\d{4}/g;
    const phones = content.match(phoneRegex) || [];
    if (phones.length > 0) {
      score += 0.2;
      foundInfo.push({ type: 'phone', count: phones.length });
    }
    
    // Verificar endereços (palavras-chave)
    const addressKeywords = ['rua', 'avenida', 'av.', 'street', 'address', 'endereço', 'cep'];
    let addressCount = 0;
    addressKeywords.forEach(keyword => {
      if (content.toLowerCase().includes(keyword)) {
        addressCount++;
      }
    });
    
    if (addressCount > 2) {
      score += 0.1;
      foundInfo.push({ type: 'address', indicators: addressCount });
    }
    
    return {
      score: Math.min(score, 1),
      foundInfo
    };
  }

  /**
   * Calcula a pontuação final combinando todas as análises
   */
  calculateFinalScore(formAnalysis, keywordAnalysis, linkAnalysis, contactInfoAnalysis) {
    // Pesos para cada tipo de análise
    const weights = {
      forms: 0.5,      // Formulários têm peso maior
      keywords: 0.2,
      links: 0.2,
      contactInfo: 0.1
    };
    
    const finalConfidence = 
      (formAnalysis.confidence * weights.forms) +
      (keywordAnalysis.confidence * weights.keywords) +
      (linkAnalysis.score * weights.links) +
      (contactInfoAnalysis.score * weights.contactInfo);
    
    const hasForm = formAnalysis.hasContactForm || 
                   (finalConfidence > 0.4 && (linkAnalysis.foundLinks.length > 0 || contactInfoAnalysis.foundInfo.length > 0));
    
    let explanation = `Análise combinada: `;
    explanation += `Formulários (${(formAnalysis.confidence * 100).toFixed(1)}%), `;
    explanation += `Palavras-chave (${(keywordAnalysis.confidence * 100).toFixed(1)}%), `;
    explanation += `Links (${(linkAnalysis.score * 100).toFixed(1)}%), `;
    explanation += `Info de contato (${(contactInfoAnalysis.score * 100).toFixed(1)}%). `;
    
    if (formAnalysis.hasContactForm) {
      explanation += `Formulário de contato detectado com ${formAnalysis.formsFound} formulário(s).`;
    } else if (hasForm) {
      explanation += `Elementos de contato detectados sem formulário explícito.`;
    } else {
      explanation += `Nenhum formulário de contato claro detectado.`;
    }
    
    return {
      hasForm,
      confidence: Math.min(finalConfidence, 1),
      explanation
    };
  }
}

module.exports = ContactFormAgent;

