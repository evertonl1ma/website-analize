const { OpenAI } = require('openai');

// Configuração da OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Função auxiliar para fazer chamadas à API da OpenAI
 * @param {string} prompt - O prompt para enviar à IA
 * @param {string} systemMessage - Mensagem de sistema para definir o comportamento da IA
 * @param {string} model - Modelo a ser usado (padrão: gpt-3.5-turbo)
 * @returns {Promise<string>} - Resposta da IA
 */
async function callOpenAI(prompt, systemMessage = '', model = 'gpt-4.1-mini') {
  try {
    const messages = [];
    
    if (systemMessage) {
      messages.push({
        role: 'system',
        content: systemMessage
      });
    }
    
    messages.push({
      role: 'user',
      content: prompt
    });

    const response = await openai.chat.completions.create({
      model: model,
      messages: messages,
      temperature: 0.3, // Baixa temperatura para respostas mais consistentes
      max_tokens: 1000
    });

    return response.choices[0].message.content.trim();
  } catch (error) {
    console.error('Erro na chamada da OpenAI:', error);
    throw new Error(`Erro na API da OpenAI: ${error.message}`);
  }
}

/**
 * Função para análise de classificação binária (sim/não)
 * @param {string} content - Conteúdo a ser analisado
 * @param {string} question - Pergunta de classificação
 * @param {string} context - Contexto adicional para a análise
 * @returns {Promise<{result: boolean, confidence: number, explanation: string}>}
 */
async function binaryClassification(content, question, context = '') {
  const systemMessage = `Você é um especialista em análise de conteúdo web. 
Sua tarefa é responder com precisão se o conteúdo fornecido atende ao critério especificado.
Responda SEMPRE no formato JSON exato:
{
  "result": true/false,
  "confidence": 0.0-1.0,
  "explanation": "explicação breve"
}`;

  const prompt = `${context ? 'Contexto: ' + context + '\n\n' : ''}
Pergunta: ${question}

Conteúdo para análise:
${content.substring(0, 3000)}...

Analise o conteúdo e responda no formato JSON especificado.`;

  try {
    const response = await callOpenAI(prompt, systemMessage);
    
    // Tentar fazer parse do JSON
    let parsed;
    try {
      parsed = JSON.parse(response);
    } catch (parseError) {
      console.error('Erro ao fazer parse da resposta JSON:', parseError);
      // Tentar extrair informações da resposta mesmo se não for JSON válido
      const hasPositiveIndicators = response.toLowerCase().includes('true') || 
                                   response.toLowerCase().includes('sim') ||
                                   response.toLowerCase().includes('yes');
      
      return {
        result: hasPositiveIndicators,
        confidence: hasPositiveIndicators ? 0.3 : 0.1,
        explanation: 'Resposta da IA não estava em formato JSON válido'
      };
    }
    
    // Validar estrutura da resposta
    if (typeof parsed.result !== 'boolean') {
      parsed.result = false;
    }
    if (typeof parsed.confidence !== 'number' || parsed.confidence < 0 || parsed.confidence > 1) {
      parsed.confidence = 0.5;
    }
    if (typeof parsed.explanation !== 'string') {
      parsed.explanation = 'Análise realizada com sucesso';
    }
    
    return parsed;
    
  } catch (error) {
    console.error('Erro na classificação binária:', error);
    return {
      result: false,
      confidence: 0,
      explanation: `Erro na análise: ${error.message}`
    };
  }
}

module.exports = {
  openai,
  callOpenAI,
  binaryClassification
};

